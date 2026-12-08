import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Button, UncontrolledDropdown, DropdownToggle, DropdownMenu, DropdownItem, Modal, ModalBody, ModalFooter, Input } from 'reactstrap';
import { useTranslation } from 'react-i18next';
import { TRANSLATE_NAMESPACE } from '../../../../constants';
import { findPath, getAboveBlockNode } from '../../../core';
import { ModalHeader } from '../../../../components';
import { insertFormula, updateFormula } from '../helper';

const FormulaModal = ({ editor, formula, formulaElement, onCloseModal }) => {
  const oldFormulaRef = useRef(formula);
  const selectionRef = useRef(editor.selection);
  const initialInline = Boolean(formulaElement?.inline);
  const [isInline, setIsInline] = useState(initialInline);
  const [newFormula, setNewFormula] = useState(formula);
  const [modifyPath, setModifyPath] = useState(null);
  const formulaPreviewRef = useRef(null);
  const { t } = useTranslation(TRANSLATE_NAMESPACE);

  const isEmpty = !newFormula.trim();
  const hasLineBreak = isInline && /[\r\n]/.test(newFormula);
  const isDisabled = isEmpty || hasLineBreak || (newFormula === oldFormulaRef.current && isInline === initialInline);

  // record current selection position
  useEffect(() => {
    if (formulaElement) {
      setModifyPath(findPath(editor, formulaElement));
      return;
    }
    const node = getAboveBlockNode(editor);
    if (node) {
      setModifyPath(node[1]);
      return;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (formulaPreviewRef.current) {
      formulaPreviewRef.current.innerHTML = '';
      if (!isEmpty) {
        const dom = window.MathJax.tex2svg(newFormula);
        formulaPreviewRef.current.appendChild(dom);
      }
    }
  });

  const onFormulaChange = useCallback((event) => {
    setNewFormula(event.target.value);
  }, []);

  const handleUpdateFormula = useCallback(() => {

    const data = { formula: newFormula, inline: isInline, at: modifyPath, selection: selectionRef.current };
    if (oldFormulaRef.current) {
      updateFormula(editor, data);
    } else {
      insertFormula(editor, data);
    }
    onCloseModal();
  }, [editor, isInline, modifyPath, newFormula, onCloseModal]);

  return (
    <Modal isOpen={true} toggle={onCloseModal} autoFocus={false} returnFocusAfterClose={false} wrapClassName='formula-dialog-wrapper'>
      <ModalHeader toggle={onCloseModal}>{t('Insert_formula')}</ModalHeader>
      <ModalBody>
        <div className="form-group">
          <label className="form-check-label">{t('Display_style')}</label>
          <UncontrolledDropdown className="d-block mb-0">
            <DropdownToggle tag="button" type="button" className="form-control d-flex align-items-center justify-content-between formula-style-toggle">
              <span>{t(isInline ? 'Inline' : 'Block')}</span>
              <i className="iconfont icon-drop-down" />
            </DropdownToggle>
            <DropdownMenu className="w-100 formula-style-menu">
              <DropdownItem className="formula-style-item" onClick={() => setIsInline(false)}>
                <span>{t('Block')}</span>
                {!isInline && <i className="iconfont icon-check-mark" />}
              </DropdownItem>
              <DropdownItem className="formula-style-item" onClick={() => setIsInline(true)}>
                <span>{t('Inline')}</span>
                {isInline && <i className="iconfont icon-check-mark" />}
              </DropdownItem>
            </DropdownMenu>
          </UncontrolledDropdown>
        </div>
        <div className="form-group">
          <label className="form-check-label">{t('Formula')}</label>
          <Input
            type="textarea"
            rows={1}
            className="form-control"
            placeholder={t('Please_enter_formula')}
            value={newFormula}
            invalid={hasLineBreak}
            autoFocus={true}
            onChange={onFormulaChange}
          />
          {isInline && (
            <div className={hasLineBreak ? 'formula-inline-tip formula-inline-error' : 'formula-inline-tip'}>
              {t(hasLineBreak ? 'Inline_formula_line_break_tip' : 'Inline_formula_tip')}
            </div>
          )}
        </div>
        <div className="form-group mb-0">
          <label className="form-check-label">{t('Rendered_formula')}</label>
          <div className="formula-preview">
            {isEmpty && <span className="formula-preview-empty">{t('No_formula_yet')}</span>}
            <div ref={formulaPreviewRef} className={isEmpty ? 'd-none' : ''} />
          </div>
        </div>
      </ModalBody>
      <ModalFooter>
        <Button color="secondary" onClick={onCloseModal}>{t('Cancel')}</Button>
        <Button color="primary" disabled={isDisabled} onClick={handleUpdateFormula}>{t('Insert_formula')}</Button>
      </ModalFooter>
    </Modal>
  );
};

export default FormulaModal;

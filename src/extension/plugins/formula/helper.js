import { Editor, Node, Path, Text, Transforms } from 'slate';
import slugid from 'slugid';
import { getNodeType, getSelectedElems } from '../../core/queries';
import { focusEditor } from '../../core/transforms/focus-editor';
import { ELementTypes } from '../../constants';
import { BLOCKQUOTE, FORMULA, LINK, PARAGRAPH } from '../../constants/element-types';
import { generateDefaultText } from '../../core';

export const isMenuDisabled = (editor, readonly = false) => {
  if (readonly) return true;
  const { selection } = editor;
  if (!selection) return false;
  const selectedElems = getSelectedElems(editor);
  // Check if the selected element is illegal
  const isSelectedIllegalElement = selectedElems.some(elem => {
    const { type } = elem;
    if (editor.isVoid(elem)) return true;
    const unSupportTypes = [
      ELementTypes.CODE_BLOCK,
      ELementTypes.CODE_LINE,
      ELementTypes.TABLE,
      ELementTypes.TABLE_CELL,
      ELementTypes.TABLE_ROW,
      ELementTypes.HEADER1,
      ELementTypes.HEADER2,
      ELementTypes.HEADER3,
      ELementTypes.HEADER4,
      ELementTypes.HEADER5,
      ELementTypes.HEADER6,
      ELementTypes.LIST_ITEM,
      ELementTypes.UNORDERED_LIST,
      ELementTypes.ORDERED_LIST,
    ];
    if (unSupportTypes.includes(type)) return true;
    return false;
  });
  if (isSelectedIllegalElement) return true;
  return false;
};

export const isFormulaActive = (editor) => {
  return isFormulaType(editor);
};

export const isFormulaType = (editor) => {
  const [match] = Editor.nodes(editor, {
    match: n => getNodeType(n) === ELementTypes.FORMULA,
    universal: true,
  });
  return !!match;
};

const createFormula = (formula, inline = false) => ({
  id: slugid.nice(),
  type: FORMULA,
  ...(inline ? { inline: true } : {}),
  data: { formula },
  children: [generateDefaultText()],
});

export const insertFormula = (editor, data) => {
  const { formula, inline = false, at, selection } = data;
  const inlineAt = inline && getInlineAt(editor, selection);
  if (inlineAt) {
    Transforms.insertNodes(editor, createFormula(formula, true), { at: inlineAt, select: true });
    Transforms.move(editor);
    focusEditor(editor);
    return;
  }

  const blockAt = getBlockAt(editor, at);
  const node = inline ? wrapInlineFormula(formula) : createFormula(formula);
  Transforms.insertNodes(editor, node, { at: blockAt });
  Transforms.select(editor, Editor.start(editor, inline ? [...blockAt, 2] : blockAt));
  focusEditor(editor);
};

const hasContent = (nodes) => nodes.some(node => !Text.isText(node) || node.text !== '');

const wrapInlineFormula = (formula) => ({
  id: slugid.nice(),
  type: PARAGRAPH,
  children: [generateDefaultText(), createFormula(formula, true), generateDefaultText()],
});

const getBlockAt = (editor, at) => {
  if (!at?.length) return [editor.children.length];
  if (at.length > 1 && Node.get(editor, Path.parent(at)).type !== BLOCKQUOTE) return [at[0] + 1];
  return Node.string(Node.get(editor, at)) ? Path.next(at) : at;
};

const getInlineAt = (editor, selection) => {
  if (!selection) return null;
  const link = Editor.above(editor, { at: selection, match: n => n.type === LINK });
  return link ? Editor.after(editor, link[1]) : selection;
};

export const updateFormula = (editor, data) => {
  const { formula, inline, at } = data;
  if (!at) return;

  const node = Node.get(editor, at);
  if (Boolean(node.inline) === Boolean(inline)) {
    Transforms.setNodes(editor, { data: { formula } }, { at: at, void: true });
    focusEditor(editor);
    return;
  }

  // Block -> Inline
  if (inline) {
    Editor.withoutNormalizing(editor, () => {
      Transforms.removeNodes(editor, { at });
      Transforms.insertNodes(editor, wrapInlineFormula(formula), { at });
      Transforms.select(editor, Editor.start(editor, [...at, 2]));
    });
    focusEditor(editor);
    return;
  }

  // Inline -> Block
  const parentPath = Path.parent(at);
  const parent = Node.get(editor, parentPath);
  const index = at[at.length - 1];
  const before = parent.children.slice(0, index);
  const after = parent.children.slice(index + 1);
  const hasBefore = hasContent(before);
  const hasAfter = hasContent(after);
  const blockFormula = createFormula(formula);
  const canSplitInPlace = parent.type === PARAGRAPH && (parentPath.length === 1 || Node.get(editor, Path.parent(parentPath)).type === BLOCKQUOTE);

  Editor.withoutNormalizing(editor, () => {
    let targetPath;
    if (canSplitInPlace) {
      const nodes = [
        ...(hasBefore ? [{ ...parent, id: slugid.nice(), children: before }] : []),
        blockFormula,
        ...(hasAfter ? [{ id: slugid.nice(), type: PARAGRAPH, children: after }] : []),
      ];
      Transforms.removeNodes(editor, { at: parentPath });
      Transforms.insertNodes(editor, nodes, { at: parentPath });
      targetPath = hasBefore ? Path.next(parentPath) : parentPath;
    } else {
      Transforms.removeNodes(editor, { at });
      targetPath = parentPath.length === 1 && !hasBefore ? parentPath : [at[0] + 1];
      Transforms.insertNodes(editor, blockFormula, { at: targetPath });
    }
    Transforms.select(editor, Editor.start(editor, targetPath));
  });
  focusEditor(editor);
};

import { Transforms } from 'slate';
import { ELementTypes } from '../../constants';
import { generateEmptyElement, isLastNode } from '../../core';

const withFormula = (editor) => {
  const { isInline, isVoid, normalizeNode } = editor;
  const newEditor = editor;

  newEditor.isInline = element => {
    if (element.type === ELementTypes.FORMULA && element.inline) return true;
    return isInline(element);
  };

  newEditor.isVoid = (element) => {
    const { type } = element;

    if (type === ELementTypes.FORMULA) return true;
    return isVoid(element);
  };

  newEditor.normalizeNode = ([node, path]) => {
    if (node.type === ELementTypes.FORMULA) {
      const isLast = isLastNode(newEditor, node);
      if (isLast) {
        const paragraph = generateEmptyElement(ELementTypes.PARAGRAPH);
        Transforms.insertNodes(newEditor, paragraph, { at: [path[0] + 1] });
      }
    }
    normalizeNode([node, path]);
  };

  return newEditor;
};

export default withFormula;

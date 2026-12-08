import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MarkdownEditor, EventBus, EXTERNAL_EVENTS } from '@seafile/seafile-editor';
import { Button } from 'reactstrap';
import editorApi from '../api';
import { serverConfig } from '../setting';
import toaster from '../commons/toast';

import '../assets/css/seafile-editor.css';

export default function SeafileEditor() {

  const editorRef = useRef(null);
  const isSavingRef = useRef(false);
  const [fileContent, setFileContent] = useState('');
  const [isFetching, setIsFetching] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [contentVersion, setContentVersion] = useState(0);

  useEffect(() => {
    editorApi.login()
      .then(() => editorApi.getFileContent())
      .then(res => setFileContent(res.data))
      .catch(() => setLoadFailed(true))
      .finally(() => setIsFetching(false));
  }, []);

  const onHelperClick = useCallback(() => {
    const eventBus = EventBus.getInstance();
    eventBus.dispatch(EXTERNAL_EVENTS.ON_HELP_INFO_TOGGLE, true);
  }, []);

  const onSave = useCallback(async () => {
    if (isFetching || loadFailed || !editorRef.current || isSavingRef.current) return;

    isSavingRef.current = true;
    setIsSaving(true);
    try {
      await editorApi.saveContent(editorRef.current.getValue());
      toaster.success('保存文件成功');
    } catch {
      toaster.danger('保存文件失败，请重试');
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  }, [isFetching, loadFailed]);

  const onContentChanged = useCallback(() => {
    setContentVersion(contentVersion + 1);
  }, [contentVersion]);

  return (
    <div className='seafile-editor'>
      <div className='seafile-editor-header'>
        <div className='mr-4'>{`Content Version ${contentVersion}`}</div>
        <Button className='mr-2' disabled={isFetching || loadFailed || isSaving} onClick={onSave}>
          {isSaving ? 'Saving…' : 'Save'}
        </Button>
        <span className='helper' onClick={onHelperClick}>显示帮助</span>
      </div>
      {loadFailed ? (
        <div className='alert alert-danger' role='alert'>文件加载失败，请刷新页面重试。</div>
      ) : (
        <MarkdownEditor
          ref={editorRef}
          isFetching={isFetching}
          value={fileContent}
          editorApi={editorApi}
          mathJaxSource={serverConfig.mathJaxSource}
          onSave={onSave}
          onContentChanged={onContentChanged}
        />
      )}
    </div>
  );
}

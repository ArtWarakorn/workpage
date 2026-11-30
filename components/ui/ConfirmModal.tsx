'use client';

import { useRef, useState } from 'react';
import { getErrorMessage } from '@/lib/errors';
import Button from './Button';
import { FormError } from './Field';
import Modal, { type ModalHandle } from './Modal';

interface ConfirmModalProps {
  title: string;
  message: string;
  action: string;
  pendingText?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export default function ConfirmModal({
  title,
  message,
  action,
  pendingText = 'กำลังลบ...',
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const modal = useRef<ModalHandle>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setError('');
    setPending(true);
    try {
      await onConfirm();
      modal.current?.close();
    } catch (err) {
      setError(getErrorMessage(err));
      setPending(false);
    }
  };

  return (
    <Modal ref={modal} title={title} onClose={onClose} busy={pending}>
      <p className="mb-6 text-mist">{message}</p>
      <FormError className="mb-4">{error}</FormError>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
        <Button variant="quiet" onClick={() => modal.current?.close()} disabled={pending}>
          ยกเลิก
        </Button>
        <Button variant="dangerSolid" onClick={handleConfirm} pending={pending && pendingText}>
          {action}
        </Button>
      </div>
    </Modal>
  );
}

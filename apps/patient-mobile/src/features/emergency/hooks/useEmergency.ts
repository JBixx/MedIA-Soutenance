import { useState, useCallback } from 'react';

export function useEmergency() {
  const [isRequesting, setIsRequesting] = useState(false);
  const [isRequested, setIsRequested] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const requestEmergency = useCallback(async () => {
    setIsRequesting(true);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setIsRequesting(false);
    setIsRequested(true);
    setShowConfirmModal(false);
  }, []);

  const openConfirmation = useCallback(() => {
    setShowConfirmModal(true);
  }, []);

  const closeConfirmation = useCallback(() => {
    setShowConfirmModal(false);
  }, []);

  const resetEmergency = useCallback(() => {
    setIsRequested(false);
    setIsRequesting(false);
    setShowConfirmModal(false);
  }, []);

  return {
    isRequesting,
    isRequested,
    showConfirmModal,
    requestEmergency,
    openConfirmation,
    closeConfirmation,
    resetEmergency,
  };
}

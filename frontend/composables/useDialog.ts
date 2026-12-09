interface DialogState {
  open: boolean;
  mode: 'confirm' | 'alert';
  title: string;
  message: string;
}

let resolver: ((value: boolean) => void) | null = null;

export const useDialog = () => {
  const state = useState<DialogState>('app-dialog-state', () => ({
    open: false,
    mode: 'alert',
    title: 'Informasi',
    message: '',
  }));

  const showConfirm = (message: string, title = 'Konfirmasi'): Promise<boolean> => {
    state.value = { open: true, mode: 'confirm', title, message };
    return new Promise((resolve) => {
      resolver = resolve;
    });
  };

  const showAlert = (message: string, title = 'Informasi'): Promise<void> => {
    state.value = { open: true, mode: 'alert', title, message };
    return new Promise((resolve) => {
      resolver = () => resolve();
    });
  };

  const resolveDialog = (result: boolean) => {
    state.value.open = false;
    if (resolver) {
      const fn = resolver;
      resolver = null;
      fn(result);
    }
  };

  return { state, showConfirm, showAlert, resolveDialog };
};

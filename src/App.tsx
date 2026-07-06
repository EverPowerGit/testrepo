import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import ContractService from './services/contract-service';
import ApiService from './services/api-service';
import AppRoutes from './routes/routes';
import Snackbar from './Components/Shared/Snackbar';
import Loading from './Components/Shared/Loading';
import { setConnected, setRoles } from './features/auth/authSlice';
import { showSnackbar } from './features/snackbar/snackbarSlice';

export default function App() {
  const dispatch = useDispatch();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        await ContractService.getInstance().init();
        const pk = ApiService.getInstance().getPublicKeyHex();
        if (pk) dispatch(setConnected({ address: pk }));
        const roles = await ApiService.getInstance().detectRoles();
        dispatch(setRoles(roles));
        setReady(true);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to initialize the contract client.';
        dispatch(showSnackbar({ message: msg, severity: 'error' }));
      }
    };
    void init();
  }, [dispatch]);

  if (!ready) return <Loading text="Connecting to contract..." />;

  return (
    <>
      <AppRoutes />
      <Snackbar />
    </>
  );
}

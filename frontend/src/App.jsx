import { useEffect } from "react";
import AppRoutes from "./routes/AppRoutes";
import { restoreSession } from "./services/authService";

function App() {
  useEffect(() => {
    restoreSession();
  }, []);

  return <AppRoutes />;
}

export default App;

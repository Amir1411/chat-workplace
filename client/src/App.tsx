import { useState } from "react";
import { useUser } from "./hooks/useUser";
import Login from "./page/auth/login";
import Register from "./page/auth/register";
import { MainPage } from "./page/main";
import { UserProvider } from "./context/user/UserProvider";
import { AppDataProvider } from "./context/appData";
import { PresenceProvider } from "./context/presence";
import { ContactsProvider } from "./context/contacts";
import { ConversationProvider } from "./context/conversation";
import { MessageContentProvider } from "./context/messageContent";

type AuthMode = "login" | "register";

const AuthWrapper = () => {
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const { isAuthenticated } = useUser();

  if (!isAuthenticated) {
    return (
      <>
        {authMode === "login" ? (
          <Login onSwitchToRegister={() => setAuthMode("register")} />
        ) : (
          <Register onSwitchToLogin={() => setAuthMode("login")} />
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <PresenceProvider>
        <ConversationProvider>
          <ContactsProvider>
            <AppDataProvider>
              <MessageContentProvider>
                <MainPage />
              </MessageContentProvider>
            </AppDataProvider>
          </ContactsProvider>
        </ConversationProvider>
      </PresenceProvider>
    </div>
  );
};

const App = () => {
  return (
    <UserProvider>
      <AuthWrapper />
    </UserProvider>
  );
};

export default App;

import React, { useState ,useEffect} from "react";
import LoginPage from "./Components/Login";
import StudentDashboard from "./Components/StudentDashboard";
import Dashboard from "./Components/Dashboard";
import CreateSurvey from "./Components/CreateSurvey";

function App() {
  const [page, setPage] = useState("login");
  const [user, setUser] = useState(null);
  

  const handleLogin = (userData) => {
    console.log("LOGIN DATA:", userData);
    setUser(userData);   // only set user here
  };

  // ✅ Navigation AFTER user is set
  useEffect(() => {
    if (user) {
      if (user.role === "admin" || user.role === "teacher") {
        setPage("dashboard");
      } else {
        setPage("studentDashboard");
      }
    }
  }, [user]);

  return (
    <>
      {page === "login" && (
        <LoginPage onLogin={handleLogin} />
      )}

      {page === "dashboard" && (
        <Dashboard onNavigate={setPage} userId={user.userId} />
      )}

      {page === "studentDashboard" && (
        <StudentDashboard onNavigate={setPage} userId={user.userId}  />
      )}

      {page === "createSurvey" && (
        <CreateSurvey onNavigate={setPage} userId={user.userId} />
      )}
      
      
    </>
  );
}
export default App;
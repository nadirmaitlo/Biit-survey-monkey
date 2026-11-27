import React from "react";
import { Link } from "react-router-dom";

function Navbar() {
  return (
    <nav className="navbar navbar-dark bg-dark navbar-expand-lg">
      <div className="container">
        <Link className="navbar-brand" to="/dashboard">
          BIIT Survey
        </Link>

        <div>
          <Link className="btn btn-outline-light me-2" to="/create">
            Create Survey
          </Link>
          <Link className="btn btn-outline-light" to="/surveys">
            Surveys
          </Link>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
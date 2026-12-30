import React from "react";
import { Link } from "react-router-dom";
import { PageContainer } from "../components/layout/PageContainer";
import { Button } from "../components/ui/Button";

export function UnauthorizedPage() {
  return (
    <PageContainer maxWidth="max-w-md">
      <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm text-center space-y-4">
        <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
          !
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Access Restricted</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          You do not have the required permissions or role to access this portal.
        </p>
        <div className="pt-4 flex flex-col space-y-2">
          <Link to="/">
            <Button className="w-full">Return to Home</Button>
          </Link>
          <Link to="/login">
            <Button variant="ghost" className="w-full">
              Citizen Login
            </Button>
          </Link>
        </div>
      </div>
    </PageContainer>
  );
}


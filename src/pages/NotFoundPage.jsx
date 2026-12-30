import React from "react";
import { Link } from "react-router-dom";
import { PageContainer } from "../components/layout/PageContainer";
import { Button } from "../components/ui/Button";

export function NotFoundPage() {
  return (
    <PageContainer maxWidth="max-w-md">
      <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm text-center space-y-4">
        <div className="text-4xl font-extrabold text-slate-400">404</div>
        <h1 className="text-2xl font-bold text-slate-900">Page Not Found</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          The requested page does not exist or has been moved.
        </p>
        <div className="pt-4">
          <Link to="/">
            <Button className="w-full">Back to Home</Button>
          </Link>
        </div>
      </div>
    </PageContainer>
  );
}


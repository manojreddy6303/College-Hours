import React, { Component } from 'react';
import Sidebar from './Sidebar';
import Chatbot from './Chatbot';
import { Outlet } from 'react-router-dom';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error, info) { console.error("Poisonous Component Crash:", error, info); }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 bg-red-50 border border-red-200 rounded-2xl m-4 text-center">
          <h2 className="text-xl font-bold text-red-700 mb-2">A dashboard component failed to load.</h2>
          <p className="text-red-500 mb-4 font-medium">This usually happens during high-load demo sessions. Please refresh the page.</p>
          <button onClick={() => window.location.reload()} className="bg-red-600 text-white px-6 py-2 rounded-lg font-bold">Refresh Application</button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function Layout() {
  return (
    <div className="flex h-screen w-full bg-page-bg overflow-hidden text-slate-800">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-4 md:p-8 relative pb-24 md:pb-8 page-transition">
        <ErrorBoundary>
           <Outlet />
        </ErrorBoundary>
      </main>
      <Chatbot />
    </div>
  );
}

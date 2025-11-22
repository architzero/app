import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from './ui/button';
import { Scale, FileText, Upload, BarChart3, LogOut } from 'lucide-react';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-8">
            <div className="flex items-center space-x-2 cursor-pointer" onClick={() => navigate('/dashboard')} data-testid="navbar-logo">
              <Scale className="h-7 w-7 text-emerald-500" />
              <span className="text-xl font-bold text-white">LegalDoc AI</span>
            </div>
            
            <div className="hidden md:flex space-x-1">
              <Button
                variant={isActive('/dashboard') ? 'secondary' : 'ghost'}
                className={`text-sm ${isActive('/dashboard') ? 'bg-slate-800 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}
                onClick={() => navigate('/dashboard')}
                data-testid="nav-dashboard-btn"
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
              
              <Button
                variant={isActive('/upload') ? 'secondary' : 'ghost'}
                className={`text-sm ${isActive('/upload') ? 'bg-slate-800 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}
                onClick={() => navigate('/upload')}
                data-testid="nav-upload-btn"
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload
              </Button>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="text-sm text-slate-400" data-testid="user-name">
              {user.full_name}
            </div>
            <div className="px-2 py-1 bg-slate-800 rounded text-xs text-emerald-400" data-testid="user-role">
              {user.role}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-slate-300 hover:text-white hover:bg-slate-800"
              data-testid="logout-btn"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
import React, { useState } from "react";
import { useNavigate } from "react-router";
import { Input } from "src/components/ui/input";
import { Label } from "src/components/ui/label";
import { Button } from "src/components/ui/button";

const AuthLogin = () => {
  const navigate = useNavigate();
  const [station, setStation] = useState("Kitchen Station 1");
  const [pin, setPin] = useState("1234");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!pin.trim()) return;
    localStorage.setItem("dapursync_station", station);
    navigate("/live-board");
  };

  return (
    <div className="flex min-h-screen flex-1 flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-sm">
        {/* Logo Tudung Saji DapurSync */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="5.5" r="1.5" />
              <path d="M4.5 14.5C4.5 10.3579 7.85786 7 12 7C16.1421 7 19.5 10.3579 19.5 14.5H4.5Z" />
              <rect x="3" y="16.5" width="18" height="2" rx="1" />
            </svg>
          </div>
          <h1 className="text-xl font-bold tracking-tight">DapurSync KDS</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Select a work station and enter your staff PIN
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="station">Work Station</Label>
            <select
              id="station"
              value={station}
              onChange={(e) => setStation(e.target.value)}
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm font-medium"
            >
              <option value="Kitchen Station 1">Kitchen Station 1 (Main)</option>
              {/* <option value="Beverage & Dessert">Beverage &amp; Dessert</option>
              <option value="Cashier / POS Counter">Cashier / POS Counter</option> */}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pin">Staff Access PIN</Label>
            <Input
              id="pin"
              type="password"
              inputMode="numeric"
              placeholder="Enter PIN (default: 1234)"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="h-11 text-center text-lg tracking-widest"
              required
            />
          </div>

          <Button type="submit" className="h-12 w-full text-base font-bold">
            Sign In to Live Board
          </Button>
        </form>
      </div>
    </div>
  );
};

export default AuthLogin;

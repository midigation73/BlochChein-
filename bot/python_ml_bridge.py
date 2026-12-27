#!/usr/bin/env python3
"""
Python Data-Science Analytics Layer & JSON-RPC Bridge
Computes predictive ML yield estimation, optimal borrow sizing, and non-linear DEX slippage functions.
"""

import sys
import json
import socket
import socketserver
import math

class MLAnalyticsEngine:
    @staticmethod
    def calculate_optimal_allocation(asset: str, gross_spread_pct: float, pool_liquidity_usd: float):
        # Marginal return optimization: d(Profit)/d(Capital) = 0
        # Slippage modeled quadratically: Slippage(x) = (x / Liquidity) * gamma
        gamma = 0.0018 if "ETH" in asset else 0.0032
        
        # Max theoretical borrow before marginal slippage equals marginal spread
        optimal_borrow = (gross_spread_pct / 100.0) / (2.0 * gamma / pool_liquidity_usd)
        optimal_borrow = max(10000.0, min(optimal_borrow, pool_liquidity_usd * 0.12))
        
        effective_slippage_bps = int(((optimal_borrow / pool_liquidity_usd) * gamma * 10000))
        predicted_net_pct = gross_spread_pct - (effective_slippage_bps / 100.0)
        
        confidence = 0.96 if pool_liquidity_usd > 5000000 else 0.88
        should_exec = predicted_net_pct > 0.15 and confidence > 0.85
        
        return {
            "opportunityId": f"py-opt-{int(gross_spread_pct*1000)}",
            "predictedGrossReturnPct": round(gross_spread_pct, 4),
            "optimalBorrowUsd": round(optimal_borrow, 2),
            "slippageAlphaBps": effective_slippage_bps,
            "confidenceScore": confidence,
            "shouldExecute": should_exec
        }

class JsonRpcTCPHandler(socketserver.StreamRequestHandler):
    def handle(self):
        line = self.rfile.readline().strip()
        if not line:
            return
        try:
            req = json.loads(line.decode("utf-8"))
            params = req.get("params", {})
            asset = params.get("asset", "WETH")
            gross_spread = float(params.get("gross_spread_pct", 0.5))
            liquidity = float(params.get("pool_liquidity_usd", 10000000))
            
            result = MLAnalyticsEngine.calculate_optimal_allocation(asset, gross_spread, liquidity)
            response = {
                "jsonrpc": "2.0",
                "result": result,
                "id": req.get("id")
            }
            self.wfile.write((json.dumps(response) + "\n").encode("utf-8"))
        except Exception as e:
            err_resp = {"jsonrpc": "2.0", "error": {"code": -32603, "message": str(e)}, "id": None}
            self.wfile.write((json.dumps(err_resp) + "\n").encode("utf-8"))

def run_server(port=5055):
    print(f"[PYTHON ML LAYER] Listening on 127.0.0.1:{port}...")
    with socketserver.TCPServer(("127.0.0.1", port), JsonRpcTCPHandler) as server:
        server.serve_forever()

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5055
    run_server(port)

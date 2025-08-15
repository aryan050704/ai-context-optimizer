import * as vscode from 'vscode';
import { TokenManager } from '../core/token-manager';
import { ContextOptimizer } from '../core/context-optimizer';

export class DashboardProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'ai-context-optimizer.dashboard';
    private _view?: vscode.WebviewView;
    private tokenManager: TokenManager;
    private contextOptimizer: ContextOptimizer;

    constructor(private readonly _extensionUri: vscode.Uri) {
        this.tokenManager = new TokenManager();
        this.contextOptimizer = new ContextOptimizer();
    }

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };

        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

        // Handle messages from the webview
        webviewView.webview.onDidReceiveMessage(async (data) => {
            switch (data.type) {
                case 'optimize':
                    await this.handleOptimize();
                    break;
                case 'clearCache':
                    this.handleClearCache();
                    break;
                case 'generateReport':
                    await this.handleGenerateReport();
                    break;
                case 'getStats':
                    this.updateStats();
                    break;
            }
        });

        // Update stats every 30 seconds
        setInterval(() => {
            this.updateStats();
        }, 30000);

        // Initial stats update
        this.updateStats();
    }

    private async handleOptimize(): Promise<void> {
        try {
            const result = await this.contextOptimizer.optimizeCurrentContext();
            this._view?.webview.postMessage({
                type: 'optimizationComplete',
                data: result
            });
        } catch (error) {
            this._view?.webview.postMessage({
                type: 'error',
                message: 'Optimization failed: ' + error
            });
        }
    }

    private handleClearCache(): void {
        this.tokenManager.clearCache();
        this._view?.webview.postMessage({
            type: 'cacheCleared'
        });
    }

    private async handleGenerateReport(): Promise<void> {
        try {
            const stats = this.tokenManager.getOptimizationStats();
            this._view?.webview.postMessage({
                type: 'reportGenerated',
                data: stats
            });
        } catch (error) {
            this._view?.webview.postMessage({
                type: 'error',
                message: 'Report generation failed: ' + error
            });
        }
    }

    private updateStats(): void {
        const usage = this.tokenManager.getCurrentUsage();
        this._view?.webview.postMessage({
            type: 'statsUpdate',
            data: {
                totalTokens: usage.totalTokens,
                cost: usage.cost,
                sessionId: usage.sessionId,
                timestamp: usage.timestamp
            }
        });
    }

    public showDashboard(): void {
        if (this._view) {
            this._view.show();
        }
    }

    private _getHtmlForWebview(webview: vscode.Webview): string {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI Context Optimizer Pro</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            margin: 0;
            padding: 16px;
            background: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
        }
        
        .header {
            display: flex;
            align-items: center;
            margin-bottom: 20px;
            padding-bottom: 12px;
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        
        .header h1 {
            margin: 0;
            font-size: 18px;
            font-weight: 600;
            color: var(--vscode-editor-foreground);
        }
        
        .stats-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            margin-bottom: 20px;
        }
        
        .stat-card {
            background: var(--vscode-editor-inactiveSelectionBackground);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            padding: 12px;
            text-align: center;
        }
        
        .stat-value {
            font-size: 24px;
            font-weight: 700;
            color: var(--vscode-textLink-foreground);
            margin-bottom: 4px;
        }
        
        .stat-label {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        
        .actions {
            display: flex;
            flex-direction: column;
            gap: 8px;
            margin-bottom: 20px;
        }
        
        .btn {
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            border-radius: 4px;
            padding: 8px 16px;
            font-size: 13px;
            cursor: pointer;
            transition: background 0.2s;
        }
        
        .btn:hover {
            background: var(--vscode-button-hoverBackground);
        }
        
        .btn-primary {
            background: var(--vscode-textLink-foreground);
        }
        
        .btn-primary:hover {
            background: var(--vscode-textLink-activeForeground);
        }
        
        .optimization-result {
            background: var(--vscode-notifications-background);
            border: 1px solid var(--vscode-notifications-border);
            border-radius: 6px;
            padding: 12px;
            margin-top: 12px;
            display: none;
        }
        
        .optimization-result.show {
            display: block;
        }
        
        .progress-bar {
            width: 100%;
            height: 4px;
            background: var(--vscode-progressBar-background);
            border-radius: 2px;
            overflow: hidden;
            margin: 8px 0;
        }
        
        .progress-fill {
            height: 100%;
            background: var(--vscode-progressBar-foreground);
            transition: width 0.3s ease;
        }
        
        .status {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            margin-top: 8px;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>🚀 AI Context Optimizer Pro</h1>
    </div>
    
    <div class="stats-grid">
        <div class="stat-card">
            <div class="stat-value" id="totalTokens">0</div>
            <div class="stat-label">Total Tokens</div>
        </div>
        <div class="stat-card">
            <div class="stat-value" id="totalCost">$0.00</div>
            <div class="stat-label">Total Cost</div>
        </div>
    </div>
    
    <div class="actions">
        <button class="btn btn-primary" id="optimizeBtn">
            🚀 Optimize Context (Ctrl+Shift+O)
        </button>
        <button class="btn" id="clearCacheBtn">
            🗑️ Clear Cache
        </button>
        <button class="btn" id="generateReportBtn">
            📊 Generate Report
        </button>
    </div>
    
    <div class="optimization-result" id="optimizationResult">
        <h3>Optimization Results</h3>
        <div id="optimizationDetails"></div>
        <div class="progress-bar">
            <div class="progress-fill" id="optimizationProgress"></div>
        </div>
        <div class="status" id="optimizationStatus"></div>
    </div>
    
    <div class="status" id="lastUpdate">
        Last updated: Just now
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        
        // Elements
        const totalTokensEl = document.getElementById('totalTokens');
        const totalCostEl = document.getElementById('totalCost');
        const optimizeBtn = document.getElementById('optimizeBtn');
        const clearCacheBtn = document.getElementById('clearCacheBtn');
        const generateReportBtn = document.getElementById('generateReportBtn');
        const optimizationResult = document.getElementById('optimizationResult');
        const optimizationDetails = document.getElementById('optimizationDetails');
        const optimizationProgress = document.getElementById('optimizationProgress');
        const optimizationStatus = document.getElementById('optimizationStatus');
        const lastUpdateEl = document.getElementById('lastUpdate');
        
        // Event listeners
        optimizeBtn.addEventListener('click', () => {
            vscode.postMessage({ type: 'optimize' });
            optimizationStatus.textContent = 'Optimizing...';
            optimizationResult.classList.add('show');
        });
        
        clearCacheBtn.addEventListener('click', () => {
            vscode.postMessage({ type: 'clearCache' });
        });
        
        generateReportBtn.addEventListener('click', () => {
            vscode.postMessage({ type: 'generateReport' });
        });
        
        // Handle messages from extension
        window.addEventListener('message', event => {
            const message = event.data;
            
            switch (message.type) {
                case 'statsUpdate':
                    updateStats(message.data);
                    break;
                case 'optimizationComplete':
                    showOptimizationResult(message.data);
                    break;
                case 'cacheCleared':
                    showMessage('Cache cleared successfully');
                    break;
                case 'reportGenerated':
                    showMessage('Report generated successfully');
                    break;
                case 'error':
                    showError(message.message);
                    break;
            }
        });
        
        function updateStats(data) {
            totalTokensEl.textContent = data.totalTokens.toLocaleString();
            totalCostEl.textContent = '$' + data.cost.toFixed(4);
            lastUpdateEl.textContent = 'Last updated: ' + new Date().toLocaleTimeString();
        }
        
        function showOptimizationResult(result) {
            optimizationDetails.innerHTML = \`
                <div><strong>Original:</strong> \${result.originalTokens.toLocaleString()} tokens</div>
                <div><strong>Optimized:</strong> \${result.optimizedTokens.toLocaleString()} tokens</div>
                <div><strong>Reduction:</strong> \${result.reductionPercentage.toFixed(1)}%</div>
                <div><strong>Savings:</strong> $\${result.estimatedSavings.toFixed(4)}</div>
                <div><strong>Files:</strong> \${result.selectedFiles.length}</div>
                <div><strong>Time:</strong> \${result.optimizationTime}ms</div>
            \`;
            
            const reductionPercent = result.reductionPercentage;
            optimizationProgress.style.width = Math.min(reductionPercent, 100) + '%';
            optimizationStatus.textContent = 'Optimization completed successfully!';
        }
        
        function showMessage(message) {
            optimizationStatus.textContent = message;
            optimizationResult.classList.add('show');
        }
        
        function showError(message) {
            optimizationStatus.textContent = 'Error: ' + message;
            optimizationStatus.style.color = 'var(--vscode-errorForeground)';
            optimizationResult.classList.add('show');
        }
        
        // Request initial stats
        vscode.postMessage({ type: 'getStats' });
    </script>
</body>
</html>`;
    }
}

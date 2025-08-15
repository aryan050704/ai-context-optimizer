import * as vscode from 'vscode';
import { TokenManager } from './core/token-manager';
import { DashboardProvider } from './dashboard/dashboard-provider';
import { ContextOptimizer } from './core/context-optimizer';
import { AnalyticsManager } from './core/analytics-manager';
import { UniversalAIProvider } from './providers/universal-ai-provider';

export function activate(context: vscode.ExtensionContext) {
    console.log('🚀 AI Context Optimizer Pro is now active!');

    // Initialize core services
    const tokenManager = new TokenManager();
    const contextOptimizer = new ContextOptimizer();
    const analyticsManager = new AnalyticsManager();
    const universalProvider = new UniversalAIProvider();

    // Register dashboard
    const dashboardProvider = new DashboardProvider(context.extensionUri);
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(
            'ai-context-optimizer.dashboard',
            dashboardProvider
        )
    );

    // Register commands
    const commands = [
        // Core optimization commands
        vscode.commands.registerCommand('ai-context-optimizer.optimizeContext', () => {
            contextOptimizer.optimizeCurrentContext();
        }),
        
        // Dashboard commands
        vscode.commands.registerCommand('ai-context-optimizer.showDashboard', () => {
            dashboardProvider.showDashboard();
        }),
        
        // Analytics commands
        vscode.commands.registerCommand('ai-context-optimizer.generateReport', () => {
            analyticsManager.generateOptimizationReport();
        }),
        
        // Universal AI commands
        vscode.commands.registerCommand('ai-context-optimizer.startUniversalProxy', () => {
            universalProvider.startProxy();
        }),
        
        vscode.commands.registerCommand('ai-context-optimizer.stopUniversalProxy', () => {
            universalProvider.stopProxy();
        }),
        
        // Smart file selection
        vscode.commands.registerCommand('ai-context-optimizer.smartFileSelection', () => {
            contextOptimizer.performSmartFileSelection();
        }),
        
        // Cache management
        vscode.commands.registerCommand('ai-context-optimizer.analyzeCache', () => {
            tokenManager.analyzeCache();
        }),
        
        vscode.commands.registerCommand('ai-context-optimizer.clearCache', () => {
            tokenManager.clearCache();
        }),
        
        // Cost optimization
        vscode.commands.registerCommand('ai-context-optimizer.optimizeForCost', () => {
            contextOptimizer.optimizeForCost();
        }),
        
        // Performance optimization
        vscode.commands.registerCommand('ai-context-optimizer.optimizeForPerformance', () => {
            contextOptimizer.optimizeForPerformance();
        }),
        
        // System health
        vscode.commands.registerCommand('ai-context-optimizer.systemHealthCheck', () => {
            analyticsManager.performSystemHealthCheck();
        }),
        
        // Export analytics
        vscode.commands.registerCommand('ai-context-optimizer.exportAnalytics', () => {
            analyticsManager.exportAnalyticsData();
        })
    ];

    // Register all commands
    context.subscriptions.push(...commands);

    // Initialize real-time monitoring
    tokenManager.startMonitoring();
    analyticsManager.startAnalyticsCollection();

    // Show welcome message
    vscode.window.showInformationMessage(
        '🚀 AI Context Optimizer Pro activated! Use Ctrl+Shift+O to optimize context or click the dashboard icon.'
    );
}

export function deactivate() {
    console.log('🛑 AI Context Optimizer Pro deactivated');
}

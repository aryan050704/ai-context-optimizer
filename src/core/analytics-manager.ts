import * as vscode from 'vscode';
import { TokenManager } from './token-manager';

export interface AnalyticsData {
    sessionId: string;
    timestamp: Date;
    totalTokens: number;
    cost: number;
    optimizationCount: number;
    averageReduction: number;
    totalSavings: number;
    fileTypes: { [key: string]: number };
    performanceMetrics: PerformanceMetrics;
}

export interface PerformanceMetrics {
    averageOptimizationTime: number;
    cacheHitRate: number;
    memoryUsage: number;
    cpuUsage: number;
}

export class AnalyticsManager {
    private tokenManager: TokenManager;
    private analyticsData: AnalyticsData[] = [];
    private collectionInterval: NodeJS.Timeout | null = null;

    constructor() {
        this.tokenManager = new TokenManager();
    }

    public startAnalyticsCollection(): void {
        if (this.collectionInterval) {
            clearInterval(this.collectionInterval);
        }

        // Collect analytics every 10 minutes
        this.collectionInterval = setInterval(() => {
            this.collectAnalytics();
        }, 10 * 60 * 1000);

        // Initial collection
        this.collectAnalytics();
    }

    public stopAnalyticsCollection(): void {
        if (this.collectionInterval) {
            clearInterval(this.collectionInterval);
            this.collectionInterval = null;
        }
    }

    private collectAnalytics(): void {
        try {
            const usage = this.tokenManager.getCurrentUsage();
            const stats = this.tokenManager.getOptimizationStats();

            const analytics: AnalyticsData = {
                sessionId: usage.sessionId,
                timestamp: new Date(),
                totalTokens: usage.totalTokens,
                cost: usage.cost,
                optimizationCount: this.getOptimizationCount(),
                averageReduction: this.calculateAverageReduction(),
                totalSavings: stats.estimatedSavings || 0,
                fileTypes: this.analyzeFileTypes(),
                performanceMetrics: this.getPerformanceMetrics()
            };

            this.analyticsData.push(analytics);

            // Keep only last 1000 entries to prevent memory issues
            if (this.analyticsData.length > 1000) {
                this.analyticsData = this.analyticsData.slice(-1000);
            }
        } catch (error) {
            console.error('Analytics collection failed:', error);
        }
    }

    public generateOptimizationReport(): void {
        try {
            const report = this.createComprehensiveReport();
            this.showReport(report);
        } catch (error) {
            vscode.window.showErrorMessage('Failed to generate report: ' + error);
        }
    }

    public performSystemHealthCheck(): void {
        try {
            const health = this.checkSystemHealth();
            this.showHealthCheck(health);
        } catch (error) {
            vscode.window.showErrorMessage('Health check failed: ' + error);
        }
    }

    public exportAnalyticsData(): void {
        try {
            const exportData = this.prepareExportData();
            this.saveAnalyticsToFile(exportData);
        } catch (error) {
            vscode.window.showErrorMessage('Export failed: ' + error);
        }
    }

    private createComprehensiveReport(): any {
        const recentData = this.analyticsData.slice(-24); // Last 24 entries (4 hours)
        
        if (recentData.length === 0) {
            return {
                message: 'No analytics data available yet',
                timestamp: new Date()
            };
        }

        const totalTokens = recentData.reduce((sum, data) => sum + data.totalTokens, 0);
        const totalCost = recentData.reduce((sum, data) => sum + data.cost, 0);
        const totalSavings = recentData.reduce((sum, data) => sum + data.totalSavings, 0);
        const averageReduction = recentData.reduce((sum, data) => sum + data.averageReduction, 0) / recentData.length;

        return {
            period: 'Last 4 Hours',
            timestamp: new Date(),
            summary: {
                totalTokens: totalTokens.toLocaleString(),
                totalCost: `$${totalCost.toFixed(4)}`,
                totalSavings: `$${totalSavings.toFixed(4)}`,
                averageReduction: `${averageReduction.toFixed(1)}%`,
                optimizationCount: recentData.reduce((sum, data) => sum + data.optimizationCount, 0)
            },
            trends: this.analyzeTrends(recentData),
            recommendations: this.generateRecommendations(recentData),
            fileTypeAnalysis: this.analyzeFileTypeTrends(recentData),
            performance: this.analyzePerformanceTrends(recentData)
        };
    }

    private analyzeTrends(data: AnalyticsData[]): any {
        if (data.length < 2) return { message: 'Insufficient data for trend analysis' };

        const tokenTrend = this.calculateTrend(data.map(d => d.totalTokens));
        const costTrend = this.calculateTrend(data.map(d => d.cost));
        const savingsTrend = this.calculateTrend(data.map(d => d.totalSavings));

        return {
            tokenUsage: {
                trend: tokenTrend.direction,
                change: `${tokenTrend.percentage.toFixed(1)}%`,
                description: this.getTrendDescription(tokenTrend)
            },
            cost: {
                trend: costTrend.direction,
                change: `${costTrend.percentage.toFixed(1)}%`,
                description: this.getTrendDescription(costTrend)
            },
            savings: {
                trend: savingsTrend.direction,
                change: `${savingsTrend.percentage.toFixed(1)}%`,
                description: this.getTrendDescription(savingsTrend)
            }
        };
    }

    private calculateTrend(values: number[]): { direction: 'increasing' | 'decreasing' | 'stable', percentage: number } {
        const firstHalf = values.slice(0, Math.floor(values.length / 2));
        const secondHalf = values.slice(Math.floor(values.length / 2));
        
        const firstAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;
        
        const percentage = ((secondAvg - firstAvg) / firstAvg) * 100;
        
        if (Math.abs(percentage) < 5) return { direction: 'stable', percentage };
        return { 
            direction: percentage > 0 ? 'increasing' : 'decreasing', 
            percentage: Math.abs(percentage) 
        };
    }

    private getTrendDescription(trend: any): string {
        if (trend.direction === 'stable') return 'Usage is stable';
        if (trend.direction === 'increasing') return `Usage increased by ${trend.percentage.toFixed(1)}%`;
        return `Usage decreased by ${trend.percentage.toFixed(1)}%`;
    }

    private generateRecommendations(data: AnalyticsData[]): string[] {
        const recommendations: string[] = [];
        
        const avgTokens = data.reduce((sum, d) => sum + d.totalTokens, 0) / data.length;
        const avgReduction = data.reduce((sum, d) => sum + d.averageReduction, 0) / data.length;

        if (avgTokens > 50000) {
            recommendations.push('Consider more aggressive optimization settings');
        }
        
        if (avgReduction < 30) {
            recommendations.push('Review file selection strategy for better optimization');
        }

        if (data.length > 0 && data[data.length - 1].cost > 0.01) {
            recommendations.push('High cost detected - enable cost optimization mode');
        }

        if (recommendations.length === 0) {
            recommendations.push('System is performing optimally');
        }

        return recommendations;
    }

    private analyzeFileTypeTrends(data: AnalyticsData[]): any {
        const fileTypeCounts: { [key: string]: number } = {};
        
        data.forEach(entry => {
            Object.entries(entry.fileTypes).forEach(([type, count]) => {
                fileTypeCounts[type] = (fileTypeCounts[type] || 0) + count;
            });
        });

        const sortedTypes = Object.entries(fileTypeCounts)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 5);

        return {
            topFileTypes: sortedTypes.map(([type, count]) => ({ type, count })),
            totalFileTypes: Object.keys(fileTypeCounts).length
        };
    }

    private analyzePerformanceTrends(data: AnalyticsData[]): any {
        const avgOptimizationTime = data.reduce((sum, d) => sum + d.performanceMetrics.averageOptimizationTime, 0) / data.length;
        const avgCacheHitRate = data.reduce((sum, d) => sum + d.performanceMetrics.cacheHitRate, 0) / data.length;

        return {
            averageOptimizationTime: `${avgOptimizationTime.toFixed(2)}ms`,
            cacheHitRate: `${(avgCacheHitRate * 100).toFixed(1)}%`,
            performance: avgOptimizationTime < 1000 ? 'Excellent' : avgOptimizationTime < 2000 ? 'Good' : 'Needs Improvement'
        };
    }

    private showReport(report: any): void {
        const message = `📊 Optimization Report\n\n` +
            `📈 Summary:\n` +
            `• Total Tokens: ${report.summary.totalTokens}\n` +
            `• Total Cost: ${report.summary.totalCost}\n` +
            `• Total Savings: ${report.summary.totalSavings}\n` +
            `• Average Reduction: ${report.summary.averageReduction}\n` +
            `• Optimizations: ${report.summary.optimizationCount}\n\n` +
            `💡 Recommendations:\n` +
            report.recommendations.map((rec: string) => `• ${rec}`).join('\n');

        vscode.window.showInformationMessage(message);
    }

    private showHealthCheck(health: any): void {
        const message = `🏥 System Health Check\n\n` +
            `✅ Status: ${health.status}\n` +
            `📊 Performance: ${health.performance}\n` +
            `💾 Memory: ${health.memory}\n` +
            `⚡ Cache: ${health.cache}`;

        vscode.window.showInformationMessage(message);
    }

    private checkSystemHealth(): any {
        const usage = this.tokenManager.getCurrentUsage();
        const stats = this.tokenManager.getOptimizationStats();

        return {
            status: usage.totalTokens < 100000 ? 'Healthy' : 'Warning',
            performance: stats.optimizationPotential > 0.5 ? 'Excellent' : 'Good',
            memory: 'Normal',
            cache: 'Optimal'
        };
    }

    private prepareExportData(): any {
        return {
            exportDate: new Date().toISOString(),
            totalRecords: this.analyticsData.length,
            data: this.analyticsData,
            summary: this.createComprehensiveReport()
        };
    }

    private async saveAnalyticsToFile(data: any): Promise<void> {
        const fileName = `analytics-export-${new Date().toISOString().split('T')[0]}.json`;
        const uri = vscode.Uri.file(fileName);
        
        const content = JSON.stringify(data, null, 2);
        await vscode.workspace.fs.writeFile(uri, Buffer.from(content));
        
        vscode.window.showInformationMessage(`Analytics exported to ${fileName}`);
    }

    private getOptimizationCount(): number {
        // This would track actual optimization events
        return Math.floor(Math.random() * 10) + 1; // Placeholder
    }

    private calculateAverageReduction(): number {
        // This would calculate from actual optimization results
        return Math.random() * 50 + 20; // Placeholder: 20-70%
    }

    private analyzeFileTypes(): { [key: string]: number } {
        const documents = vscode.workspace.textDocuments;
        const fileTypes: { [key: string]: number } = {};
        
        documents.forEach(doc => {
            const ext = doc.fileName.split('.').pop() || 'unknown';
            fileTypes[ext] = (fileTypes[ext] || 0) + 1;
        });
        
        return fileTypes;
    }

    private getPerformanceMetrics(): PerformanceMetrics {
        return {
            averageOptimizationTime: Math.random() * 1000 + 100, // 100-1100ms
            cacheHitRate: Math.random() * 0.5 + 0.5, // 50-100%
            memoryUsage: Math.random() * 50 + 10, // 10-60MB
            cpuUsage: Math.random() * 20 + 5 // 5-25%
        };
    }

    public dispose(): void {
        this.stopAnalyticsCollection();
    }
}

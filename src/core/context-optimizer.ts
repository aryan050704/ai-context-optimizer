import * as vscode from 'vscode';
import * as path from 'path';
import { TokenManager } from './token-manager';

export interface FileRelevance {
    file: vscode.TextDocument;
    relevanceScore: number;
    tokenCount: number;
    fileType: string;
    importance: 'high' | 'medium' | 'low';
}

export interface OptimizationResult {
    originalTokens: number;
    optimizedTokens: number;
    reductionPercentage: number;
    selectedFiles: string[];
    estimatedSavings: number;
    optimizationTime: number;
}

export class ContextOptimizer {
    private tokenManager: TokenManager;
    private readonly MAX_TOKENS = 50000;
    private readonly OPTIMIZATION_THRESHOLD = 0.3;

    constructor() {
        this.tokenManager = new TokenManager();
    }

    public async optimizeCurrentContext(): Promise<OptimizationResult> {
        const startTime = Date.now();
        
        try {
            // Get all open documents
            const documents = vscode.workspace.textDocuments;
            
            // Calculate current token usage
            const currentTokens = this.calculateTotalTokens(documents);
            
            // Perform smart file selection
            const selectedFiles = await this.performSmartFileSelection(documents);
            
            // Calculate optimization results
            const optimizedTokens = this.calculateTotalTokens(selectedFiles);
            const reductionPercentage = ((currentTokens - optimizedTokens) / currentTokens) * 100;
            const estimatedSavings = this.calculateSavings(currentTokens, optimizedTokens);
            
            const result: OptimizationResult = {
                originalTokens: currentTokens,
                optimizedTokens,
                reductionPercentage,
                selectedFiles: selectedFiles.map(doc => doc.fileName),
                estimatedSavings,
                optimizationTime: Date.now() - startTime
            };

            // Show results
            this.showOptimizationResults(result);
            
            return result;
        } catch (error) {
            console.error('Context optimization failed:', error);
            vscode.window.showErrorMessage('Context optimization failed. Please try again.');
            throw error;
        }
    }

    public async performSmartFileSelection(documents: vscode.TextDocument[] = []): Promise<vscode.TextDocument[]> {
        if (documents.length === 0) {
            documents = vscode.workspace.textDocuments;
        }

        // Calculate relevance scores for all files
        const fileRelevances = await Promise.all(
            documents.map(doc => this.calculateFileRelevance(doc))
        );

        // Sort by relevance score (highest first)
        fileRelevances.sort((a, b) => b.relevanceScore - a.relevanceScore);

        // Select files based on token budget
        const selectedFiles: vscode.TextDocument[] = [];
        let totalTokens = 0;

        for (const fileRelevance of fileRelevances) {
            if (totalTokens + fileRelevance.tokenCount <= this.MAX_TOKENS) {
                selectedFiles.push(fileRelevance.file);
                totalTokens += fileRelevance.tokenCount;
            } else {
                break;
            }
        }

        return selectedFiles;
    }

    private async calculateFileRelevance(document: vscode.TextDocument): Promise<FileRelevance> {
        const content = document.getText();
        const fileType = this.getFileType(document.fileName);
        const tokenCount = this.countTokens(content);
        
        // Calculate relevance score based on multiple factors
        const relevanceScore = await this.calculateRelevanceScore(document, content, fileType);
        
        // Determine importance level
        const importance = this.determineImportance(relevanceScore, fileType);

        return {
            file: document,
            relevanceScore,
            tokenCount,
            fileType,
            importance
        };
    }

    private async calculateRelevanceScore(document: vscode.TextDocument, content: string, fileType: string): Promise<number> {
        let score = 0;

        // Factor 1: File type importance
        score += this.getFileTypeScore(fileType);

        // Factor 2: File size (prefer smaller files for efficiency)
        const sizeScore = Math.max(0, 1 - (content.length / 10000)); // Normalize to 0-1
        score += sizeScore * 0.3;

        // Factor 3: Recent activity (if file was recently modified)
        const lastModified = document.uri.scheme === 'file' ? 
            (await vscode.workspace.fs.stat(document.uri)).mtime : 
            new Date();
        const timeSinceModified = Date.now() - lastModified.getTime();
        const recencyScore = Math.max(0, 1 - (timeSinceModified / (24 * 60 * 60 * 1000))); // 24 hours
        score += recencyScore * 0.2;

        // Factor 4: File location (prefer source files over config files)
        const pathScore = this.getPathScore(document.fileName);
        score += pathScore * 0.3;

        // Factor 5: Content complexity (prefer files with meaningful content)
        const complexityScore = this.calculateComplexityScore(content, fileType);
        score += complexityScore * 0.2;

        return Math.min(1, score); // Normalize to 0-1
    }

    private getFileTypeScore(fileType: string): number {
        const typeScores: { [key: string]: number } = {
            'typescript': 0.9,
            'javascript': 0.8,
            'python': 0.9,
            'java': 0.8,
            'cpp': 0.8,
            'csharp': 0.8,
            'go': 0.8,
            'rust': 0.8,
            'json': 0.4,
            'yaml': 0.4,
            'xml': 0.3,
            'markdown': 0.5,
            'html': 0.6,
            'css': 0.5,
            'config': 0.2
        };

        return typeScores[fileType] || 0.5;
    }

    private getPathScore(filePath: string): number {
        const pathParts = filePath.toLowerCase().split(path.sep);
        
        // Prefer source directories
        const sourceDirs = ['src', 'source', 'app', 'lib', 'components', 'utils'];
        const configDirs = ['config', 'configs', 'settings', 'node_modules', 'dist', 'build'];
        
        for (const part of pathParts) {
            if (sourceDirs.includes(part)) return 0.9;
            if (configDirs.includes(part)) return 0.2;
        }
        
        return 0.5;
    }

    private calculateComplexityScore(content: string, fileType: string): number {
        // Calculate complexity based on file type and content
        const lines = content.split('\n').length;
        const nonEmptyLines = content.split('\n').filter(line => line.trim().length > 0).length;
        
        if (fileType === 'config') {
            return Math.min(1, nonEmptyLines / 50); // Config files should be simple
        }
        
        // For source files, prefer files with meaningful content
        const codeLines = nonEmptyLines - this.countCommentLines(content, fileType);
        return Math.min(1, codeLines / 100);
    }

    private countCommentLines(content: string, fileType: string): number {
        const lines = content.split('\n');
        let commentLines = 0;
        
        for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('#')) {
                commentLines++;
            }
        }
        
        return commentLines;
    }

    private determineImportance(relevanceScore: number, fileType: string): 'high' | 'medium' | 'low' {
        if (relevanceScore > 0.7) return 'high';
        if (relevanceScore > 0.4) return 'medium';
        return 'low';
    }

    public optimizeForCost(): void {
        // Implement cost-focused optimization
        vscode.window.showInformationMessage('💰 Cost optimization mode activated');
        // This would implement more aggressive token reduction
    }

    public optimizeForPerformance(): void {
        // Implement performance-focused optimization
        vscode.window.showInformationMessage('⚡ Performance optimization mode activated');
        // This would prioritize speed over token reduction
    }

    private getFileType(fileName: string): string {
        const ext = path.extname(fileName).toLowerCase();
        const name = path.basename(fileName).toLowerCase();
        
        if (name.includes('config') || name.includes('settings')) return 'config';
        if (ext === '.ts' || ext === '.tsx') return 'typescript';
        if (ext === '.js' || ext === '.jsx') return 'javascript';
        if (ext === '.py') return 'python';
        if (ext === '.java') return 'java';
        if (ext === '.cpp' || ext === '.cc' || ext === '.cxx') return 'cpp';
        if (ext === '.cs') return 'csharp';
        if (ext === '.go') return 'go';
        if (ext === '.rs') return 'rust';
        if (ext === '.json') return 'json';
        if (ext === '.yaml' || ext === '.yml') return 'yaml';
        if (ext === '.xml') return 'xml';
        if (ext === '.md') return 'markdown';
        if (ext === '.html') return 'html';
        if (ext === '.css') return 'css';
        
        return 'unknown';
    }

    private countTokens(text: string): number {
        // Simple token estimation (in production, use tiktoken)
        return Math.ceil(text.length / 4);
    }

    private calculateTotalTokens(documents: vscode.TextDocument[]): number {
        return documents.reduce((total, doc) => {
            return total + this.countTokens(doc.getText());
        }, 0);
    }

    private calculateSavings(originalTokens: number, optimizedTokens: number): number {
        const costPerToken = 0.000003; // $0.003 per 1K tokens
        return (originalTokens - optimizedTokens) * costPerToken;
    }

    private showOptimizationResults(result: OptimizationResult): void {
        const message = `🚀 Context Optimization Complete!\n\n` +
            `📊 Results:\n` +
            `• Original: ${result.originalTokens.toLocaleString()} tokens\n` +
            `• Optimized: ${result.optimizedTokens.toLocaleString()} tokens\n` +
            `• Reduction: ${result.reductionPercentage.toFixed(1)}%\n` +
            `• Savings: $${result.estimatedSavings.toFixed(4)}\n` +
            `• Files: ${result.selectedFiles.length}\n` +
            `• Time: ${result.optimizationTime}ms`;

        vscode.window.showInformationMessage(message);
    }
}

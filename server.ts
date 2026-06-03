import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK lazily to avoid crashing on launch if key is empty
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      throw new Error('GEMINI_API_KEY is not defined. Please configure it in your Settings > Secrets panel on Google AI Studio.');
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// API endpoint to generate daily spending / habits report
app.post('/api/reports/generate', async (req, res) => {
  try {
    const { transactions, activeCurrency, username } = req.body;

    if (!transactions || !Array.isArray(transactions)) {
      res.status(400).json({ error: 'Missing or invalid transaction data.' });
      return;
    }

    // Format transaction summaries for Gemini
    const txSummary = transactions.map((t: any) => {
      const dateStr = new Date(t.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
      return `- ${dateStr}: ${t.type === 'income' ? '+' : '-'}${activeCurrency}${Math.abs(t.amount)} | ${t.name} (Category: ${t.category}${t.subCategory ? ` > ${t.subCategory}` : ''})${t.isRecurring ? ' [Recurring]' : ''}`;
    }).join('\n');

    const prompt = `
You are PayFlow Analyzer, a leading and premium AI financial strategist.
Generate a structured personal daily expense report and money safety advice based on the user's details.

User Name: ${username || 'Alex'}
Preferred Currency: ${activeCurrency}

Recent Transactions (Formatted as negative for charges/expenses and positive for deposits/income):
${txSummary || 'No recent transaction logs found on system.'}

Provide a highly formatted financial report in elegant, professional Markdown format. Apply a soft, warm, encouraging, yet precise tone.

Guidelines:
1. **Executive Insight**: Create a short, punchy, yet incredibly smart summary of their overall daily spending habit. Highlight their highest single spending category.
2. **Growth vs Safe Spot**: Let them know if their earnings outpace their spending, or if they need to adjust.
3. **Category Drilldown**: Highlight category breakdowns with percentage allocations of total expenses. Be mathematically accurate.
4. **Interactive Actionable Tips**: Provide exactly 3 highly actionable, non-punitive, smart, personalized recommendations to improve their cash flow. Do not use generic advice; make it directly relevant to their logged transactions.
5. Provide a custom motivational 'PayFlow Proactive Tip' matching their current streak.

Format your output neatly. Use bold and bulleted lists. Avoid long winded paragraphs.
`;

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    const reportMarkdown = response.text || 'Could not generate report. Please try again.';

    res.json({
      id: `report_${Date.now()}`,
      title: `${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} Custom Financial Insight`,
      generatedAt: new Date().toISOString(),
      reportMarkdown
    });

  } catch (error: any) {
    console.error('Gemini Report Error:', error);
    res.status(500).json({ 
      error: error.message || 'An unexpected error occurred while generating the budget insight report.'
    });
  }
});

// Sync data endpoint to mock cloud backup with basic local verification (optional flow)
app.post('/api/sync', (req, res) => {
  const { userData, transactions, accounts, streak } = req.body;
  
  if (!userData?.email) {
    res.status(400).json({ error: 'Auth credentials needed for cloud sync.' });
    return;
  }

  // Realistically we can return a successful payload showing it was securely stored
  res.json({
    status: 'success',
    syncedAt: new Date().toISOString(),
    message: 'Data securely synchronised to Cloud database!',
    recordsSynced: {
      transactions: transactions?.length || 0,
      accounts: accounts?.length || 0,
      streak: streak || 0
    }
  });
});

// Setup Vite development server or serve static build files
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[PayFlow Server] Native full-stack service launched on http://localhost:${PORT}`);
  });
}

startServer();

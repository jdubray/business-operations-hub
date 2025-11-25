require('dotenv').config();
const express = require('express');
const { google } = require('googleapis');
const cors = require('cors');
const path = require('path');
const fs = require('fs').promises;
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Google Sheets API setup
const SPREADSHEET_ID = process.env.SPREADSHEET_ID;
const SERVICE_ACCOUNT_FILE = process.env.SERVICE_ACCOUNT_FILE || 'service-account.json';

// Claude API setup
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const anthropic = ANTHROPIC_API_KEY ? new Anthropic({ apiKey: ANTHROPIC_API_KEY }) : null;

// Google Sheets authentication
async function getAuth() {
    const auth = new google.auth.GoogleAuth({
        keyFile: SERVICE_ACCOUNT_FILE,
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
    return await auth.getClient();
}

// Get Google Sheets API instance
async function getSheets() {
    const auth = await getAuth();
    return google.sheets({ version: 'v4', auth });
}

// Columnar layout: Each source is a column
// Column A = Labels, B = POS, C = DoorDash, D = UberEats, E = Grubhub, F = TOTAL
const COLUMN_MAP = {
    pos: 'B',
    doordash: 'C',
    ubereats: 'D',
    grubhub: 'E'
};

// Row layout for the summary data
const ROW_MAP = {
    // Summary section
    title: 1,
    headers: 2,
    grossSales: 3,
    tips: 4,
    netSales: 5,
    taxCollected: 6,
    commission: 7,
    marketing: 8,
    blank1: 9,
    filingTitle: 10,
    totalSales: 11,
    grossAmount: 12,
    deliverySales: 13,
    totalTips: 14,
    totalCommission: 15,
    totalMarketing: 16,
    blank2: 17,
    // Detailed sections start
    detailsTitle: 18,
    detailsHeaders: 19,
    // POS details
    posNetSales: 20,
    posServiceCharge: 21,
    // DoorDash details
    ddSubtotal: 22,
    ddNetTotal: 23,
    ddCommissionFees: 24,
    ddMerchantFees: 25,
    ddMarketingSpend: 26,
    ddMarketingFees: 27,
    ddCustomerDiscounts: 28,
    ddMarketingCredit: 29,
    ddAdjustments: 30,
    ddTransactions: 31,
    // UberEats details
    ueMarketing: 32,
    ueUberFees: 33,
    ueTotalPayout: 34,
    ueNetOrderError: 35,
    // Grubhub details
    ghDeliveryFee: 36,
    ghServiceFee: 37,
    ghRestaurantTotal: 38,
    ghDeliveryCommission: 39,
    ghProcessingFee: 40,
    ghWithheldTax: 41,
    ghRewards: 42,
    ghNetTotal: 43
};

// Field mappings per source for summary section
const SOURCE_SUMMARY_MAP = {
    pos: {
        grossSales: 'grossSales',
        tips: 'tips',
        netSales: 'taxableRevenue',
        taxCollected: 'taxCollected',
        commission: null,
        marketing: null
    },
    doordash: {
        grossSales: 'grossSales',
        tips: 'totalTips',
        netSales: 'netSales',
        taxCollected: null,
        commission: 'commissionFees',
        marketing: 'marketingSpend'
    },
    ubereats: {
        grossSales: 'earnings',
        tips: 'tips',
        netSales: 'netSales',
        taxCollected: null,
        commission: 'uberFees',
        marketing: 'marketing'
    },
    grubhub: {
        grossSales: 'subtotal',
        tips: 'tip',
        netSales: 'netSales',
        taxCollected: 'taxCollected',
        commission: 'commission',
        marketing: null
    }
};

// Detailed field mappings per source
const SOURCE_DETAIL_MAP = {
    pos: [
        { row: ROW_MAP.posNetSales, key: 'netSales', label: 'Net Sales' },
        { row: ROW_MAP.posServiceCharge, key: 'serviceCharge', label: 'Service Charge' }
    ],
    doordash: [
        { row: ROW_MAP.ddSubtotal, key: 'subtotal', label: 'Subtotal' },
        { row: ROW_MAP.ddNetTotal, key: 'netTotal', label: 'Net Total' },
        { row: ROW_MAP.ddCommissionFees, key: 'commissionFees', label: 'Commission & Fees' },
        { row: ROW_MAP.ddMerchantFees, key: 'merchantFees', label: 'Merchant Fees' },
        { row: ROW_MAP.ddMarketingSpend, key: 'marketingSpend', label: 'Marketing Spend' },
        { row: ROW_MAP.ddMarketingFees, key: 'marketingFees', label: 'Marketing Fees' },
        { row: ROW_MAP.ddCustomerDiscounts, key: 'customerDiscounts', label: 'Customer Discounts' },
        { row: ROW_MAP.ddMarketingCredit, key: 'marketingCredit', label: 'Marketing Credit' },
        { row: ROW_MAP.ddAdjustments, key: 'adjustments', label: 'Adjustments' },
        { row: ROW_MAP.ddTransactions, key: 'transactions', label: 'Transactions' }
    ],
    ubereats: [
        { row: ROW_MAP.ueMarketing, key: 'marketing', label: 'Marketing' },
        { row: ROW_MAP.ueUberFees, key: 'uberFees', label: 'Uber Fees' },
        { row: ROW_MAP.ueTotalPayout, key: 'totalPayout', label: 'Total Payout' },
        { row: ROW_MAP.ueNetOrderError, key: 'netOrderErrorAdjustments', label: 'Net Order Error Adj.' }
    ],
    grubhub: [
        { row: ROW_MAP.ghDeliveryFee, key: 'deliveryFee', label: 'Delivery Fee' },
        { row: ROW_MAP.ghServiceFee, key: 'serviceFee', label: 'Service Fee' },
        { row: ROW_MAP.ghRestaurantTotal, key: 'restaurantTotal', label: 'Restaurant Total' },
        { row: ROW_MAP.ghDeliveryCommission, key: 'deliveryCommission', label: 'Delivery Commission' },
        { row: ROW_MAP.ghProcessingFee, key: 'processingFee', label: 'Processing Fee' },
        { row: ROW_MAP.ghWithheldTax, key: 'withheldTax', label: 'Withheld Tax' },
        { row: ROW_MAP.ghRewards, key: 'rewards', label: 'Rewards' },
        { row: ROW_MAP.ghNetTotal, key: 'netTotal', label: 'Net Total' }
    ]
};

// Get sheet ID by name (needed for formatting)
async function getSheetId(sheets, sheetName) {
    const response = await sheets.spreadsheets.get({
        spreadsheetId: SPREADSHEET_ID
    });
    const sheet = response.data.sheets.find(s => s.properties.title === sheetName);
    return sheet ? sheet.properties.sheetId : null;
}

// Write data to Google Sheets (columnar layout)
async function writeToSheet(sheets, sheetName, source, parsedData) {
    const column = COLUMN_MAP[source];
    const summaryMap = SOURCE_SUMMARY_MAP[source];
    const detailMap = SOURCE_DETAIL_MAP[source];
    if (!column || !summaryMap) throw new Error(`Unknown source: ${source}`);

    const updates = [];

    // Summary fields
    const summaryFields = ['grossSales', 'tips', 'netSales', 'taxCollected', 'commission', 'marketing'];
    for (const field of summaryFields) {
        const dataKey = summaryMap[field];
        const value = dataKey ? (parsedData[dataKey] || 0) : 0;
        updates.push({
            range: `'${sheetName}'!${column}${ROW_MAP[field]}`,
            values: [[value]]
        });
    }

    // Detail fields
    if (detailMap) {
        for (const detail of detailMap) {
            const value = parsedData[detail.key] || 0;
            updates.push({
                range: `'${sheetName}'!${column}${detail.row}`,
                values: [[value]]
            });
        }
    }

    // Batch update all values
    await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId: SPREADSHEET_ID,
        resource: {
            valueInputOption: 'USER_ENTERED',
            data: updates
        }
    });

    return { column, source };
}

// Setup the sheet structure with headers, labels, formulas, and formatting
async function setupSheetStructure(sheets, sheetName) {
    // Build structure data
    const structureData = [
        // Row 1: Title
        ['REVENUE SUMMARY', 'POS', 'DoorDash', 'UberEats', 'Grubhub', 'TOTAL'],
        // Row 2: Empty
        ['', '', '', '', '', ''],
        // Row 3-8: Summary data
        ['Gross Sales', '', '', '', '', `=SUM(B${ROW_MAP.grossSales}:E${ROW_MAP.grossSales})`],
        ['Tips', '', '', '', '', `=SUM(B${ROW_MAP.tips}:E${ROW_MAP.tips})`],
        ['Net Sales (Taxable)', '', '', '', '', `=SUM(B${ROW_MAP.netSales}:E${ROW_MAP.netSales})`],
        ['Tax Collected', '', '', '', '', `=SUM(B${ROW_MAP.taxCollected}:E${ROW_MAP.taxCollected})`],
        ['Commission', '', '', '', '', `=SUM(B${ROW_MAP.commission}:E${ROW_MAP.commission})`],
        ['Marketing', '', '', '', '', `=SUM(B${ROW_MAP.marketing}:E${ROW_MAP.marketing})`],
        // Row 9: Empty
        ['', '', '', '', '', ''],
        // Row 10-16: Filing Totals
        ['FILING TOTALS', '', '', '', '', ''],
        ['Total Sales', `=F${ROW_MAP.grossSales}`, '', '', '', ''],
        ['Gross Amount (Taxable)', `=F${ROW_MAP.netSales}`, '', '', '', ''],
        ['Delivery Sales (Deduction)', `=C${ROW_MAP.netSales}+D${ROW_MAP.netSales}+E${ROW_MAP.netSales}`, '', '', '', ''],
        ['Total Tips (Payroll)', `=F${ROW_MAP.tips}`, '', '', '', ''],
        ['Total Commission', `=F${ROW_MAP.commission}`, '', '', '', ''],
        ['Total Marketing', `=F${ROW_MAP.marketing}`, '', '', '', ''],
        // Row 17: Empty
        ['', '', '', '', '', ''],
        // Row 18-19: Details header
        ['DETAILED BREAKDOWN', 'POS', 'DoorDash', 'UberEats', 'Grubhub', ''],
        ['', '', '', '', '', ''],
        // Row 20-21: POS details
        ['Net Sales', '', '', '', '', ''],
        ['Service Charge', '', '', '', '', ''],
        // Row 22-31: DoorDash details
        ['Subtotal', '', '', '', '', ''],
        ['Net Total', '', '', '', '', ''],
        ['Commission & Fees', '', '', '', '', ''],
        ['Merchant Fees', '', '', '', '', ''],
        ['Marketing Spend', '', '', '', '', ''],
        ['Marketing Fees', '', '', '', '', ''],
        ['Customer Discounts', '', '', '', '', ''],
        ['Marketing Credit', '', '', '', '', ''],
        ['Adjustments', '', '', '', '', ''],
        ['Transactions', '', '', '', '', ''],
        // Row 32-35: UberEats details
        ['Marketing (UE)', '', '', '', '', ''],
        ['Uber Fees', '', '', '', '', ''],
        ['Total Payout', '', '', '', '', ''],
        ['Net Order Error Adj.', '', '', '', '', ''],
        // Row 36-43: Grubhub details
        ['Delivery Fee', '', '', '', '', ''],
        ['Service Fee', '', '', '', '', ''],
        ['Restaurant Total', '', '', '', '', ''],
        ['Delivery Commission', '', '', '', '', ''],
        ['Processing Fee', '', '', '', '', ''],
        ['Withheld Tax', '', '', '', '', ''],
        ['Rewards', '', '', '', '', ''],
        ['Net Total (GH)', '', '', '', '', '']
    ];

    await sheets.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: `'${sheetName}'!A1:F${structureData.length}`,
        valueInputOption: 'USER_ENTERED',
        resource: { values: structureData }
    });

    // Get the sheet ID for formatting
    const sheetId = await getSheetId(sheets, sheetName);
    if (sheetId === null) return;

    // Apply formatting
    const requests = [
        // Title row (Row 1) - Bold, larger font, blue background
        {
            repeatCell: {
                range: { sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: 6 },
                cell: {
                    userEnteredFormat: {
                        backgroundColor: { red: 0.22, green: 0.46, blue: 0.67 },
                        textFormat: { bold: true, fontSize: 12, foregroundColor: { red: 1, green: 1, blue: 1 } },
                        horizontalAlignment: 'CENTER'
                    }
                },
                fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment)'
            }
        },
        // Tips row (Row 4) - Purple background for payroll highlight
        {
            repeatCell: {
                range: { sheetId, startRowIndex: ROW_MAP.tips - 1, endRowIndex: ROW_MAP.tips, startColumnIndex: 0, endColumnIndex: 6 },
                cell: {
                    userEnteredFormat: {
                        backgroundColor: { red: 0.9, green: 0.85, blue: 0.95 },
                        textFormat: { bold: true, foregroundColor: { red: 0.4, green: 0.2, blue: 0.6 } }
                    }
                },
                fields: 'userEnteredFormat(backgroundColor,textFormat)'
            }
        },
        // Net Sales row (Row 5) - Green background for taxable
        {
            repeatCell: {
                range: { sheetId, startRowIndex: ROW_MAP.netSales - 1, endRowIndex: ROW_MAP.netSales, startColumnIndex: 0, endColumnIndex: 6 },
                cell: {
                    userEnteredFormat: {
                        backgroundColor: { red: 0.85, green: 0.95, blue: 0.85 },
                        textFormat: { bold: true, foregroundColor: { red: 0.13, green: 0.55, blue: 0.13 } }
                    }
                },
                fields: 'userEnteredFormat(backgroundColor,textFormat)'
            }
        },
        // Commission row (Row 7) - Light orange background
        {
            repeatCell: {
                range: { sheetId, startRowIndex: ROW_MAP.commission - 1, endRowIndex: ROW_MAP.commission, startColumnIndex: 0, endColumnIndex: 6 },
                cell: {
                    userEnteredFormat: {
                        backgroundColor: { red: 1, green: 0.9, blue: 0.8 },
                        textFormat: { bold: true, foregroundColor: { red: 0.8, green: 0.4, blue: 0 } }
                    }
                },
                fields: 'userEnteredFormat(backgroundColor,textFormat)'
            }
        },
        // Marketing row (Row 8) - Light cyan background
        {
            repeatCell: {
                range: { sheetId, startRowIndex: ROW_MAP.marketing - 1, endRowIndex: ROW_MAP.marketing, startColumnIndex: 0, endColumnIndex: 6 },
                cell: {
                    userEnteredFormat: {
                        backgroundColor: { red: 0.85, green: 0.95, blue: 1 },
                        textFormat: { bold: true, foregroundColor: { red: 0, green: 0.5, blue: 0.7 } }
                    }
                },
                fields: 'userEnteredFormat(backgroundColor,textFormat)'
            }
        },
        // Filing Totals header (Row 10) - Bold, blue background
        {
            repeatCell: {
                range: { sheetId, startRowIndex: ROW_MAP.filingTitle - 1, endRowIndex: ROW_MAP.filingTitle, startColumnIndex: 0, endColumnIndex: 6 },
                cell: {
                    userEnteredFormat: {
                        backgroundColor: { red: 0.22, green: 0.46, blue: 0.67 },
                        textFormat: { bold: true, fontSize: 11, foregroundColor: { red: 1, green: 1, blue: 1 } }
                    }
                },
                fields: 'userEnteredFormat(backgroundColor,textFormat)'
            }
        },
        // Total Tips row - Purple highlight
        {
            repeatCell: {
                range: { sheetId, startRowIndex: ROW_MAP.totalTips - 1, endRowIndex: ROW_MAP.totalTips, startColumnIndex: 0, endColumnIndex: 2 },
                cell: {
                    userEnteredFormat: {
                        backgroundColor: { red: 0.85, green: 0.75, blue: 0.95 },
                        textFormat: { bold: true, foregroundColor: { red: 0.4, green: 0.2, blue: 0.6 } }
                    }
                },
                fields: 'userEnteredFormat(backgroundColor,textFormat)'
            }
        },
        // Total Commission row - Orange highlight
        {
            repeatCell: {
                range: { sheetId, startRowIndex: ROW_MAP.totalCommission - 1, endRowIndex: ROW_MAP.totalCommission, startColumnIndex: 0, endColumnIndex: 2 },
                cell: {
                    userEnteredFormat: {
                        backgroundColor: { red: 1, green: 0.85, blue: 0.7 },
                        textFormat: { bold: true, foregroundColor: { red: 0.8, green: 0.4, blue: 0 } }
                    }
                },
                fields: 'userEnteredFormat(backgroundColor,textFormat)'
            }
        },
        // Total Marketing row - Cyan highlight
        {
            repeatCell: {
                range: { sheetId, startRowIndex: ROW_MAP.totalMarketing - 1, endRowIndex: ROW_MAP.totalMarketing, startColumnIndex: 0, endColumnIndex: 2 },
                cell: {
                    userEnteredFormat: {
                        backgroundColor: { red: 0.8, green: 0.92, blue: 1 },
                        textFormat: { bold: true, foregroundColor: { red: 0, green: 0.5, blue: 0.7 } }
                    }
                },
                fields: 'userEnteredFormat(backgroundColor,textFormat)'
            }
        },
        // Details header (Row 18) - Gray background
        {
            repeatCell: {
                range: { sheetId, startRowIndex: ROW_MAP.detailsTitle - 1, endRowIndex: ROW_MAP.detailsTitle, startColumnIndex: 0, endColumnIndex: 6 },
                cell: {
                    userEnteredFormat: {
                        backgroundColor: { red: 0.6, green: 0.6, blue: 0.6 },
                        textFormat: { bold: true, fontSize: 11, foregroundColor: { red: 1, green: 1, blue: 1 } }
                    }
                },
                fields: 'userEnteredFormat(backgroundColor,textFormat)'
            }
        },
        // Currency format for summary data cells (B3:F8)
        {
            repeatCell: {
                range: { sheetId, startRowIndex: 2, endRowIndex: 8, startColumnIndex: 1, endColumnIndex: 6 },
                cell: {
                    userEnteredFormat: {
                        numberFormat: { type: 'CURRENCY', pattern: '"$"#,##0.00' }
                    }
                },
                fields: 'userEnteredFormat(numberFormat)'
            }
        },
        // Currency format for filing totals (B11:B16)
        {
            repeatCell: {
                range: { sheetId, startRowIndex: 10, endRowIndex: 16, startColumnIndex: 1, endColumnIndex: 2 },
                cell: {
                    userEnteredFormat: {
                        numberFormat: { type: 'CURRENCY', pattern: '"$"#,##0.00' }
                    }
                },
                fields: 'userEnteredFormat(numberFormat)'
            }
        },
        // Currency format for detailed data (B20:E43)
        {
            repeatCell: {
                range: { sheetId, startRowIndex: 19, endRowIndex: 43, startColumnIndex: 1, endColumnIndex: 5 },
                cell: {
                    userEnteredFormat: {
                        numberFormat: { type: 'CURRENCY', pattern: '"$"#,##0.00' }
                    }
                },
                fields: 'userEnteredFormat(numberFormat)'
            }
        },
        // Column A labels - Bold
        {
            repeatCell: {
                range: { sheetId, startRowIndex: 2, endRowIndex: 43, startColumnIndex: 0, endColumnIndex: 1 },
                cell: {
                    userEnteredFormat: {
                        textFormat: { bold: true }
                    }
                },
                fields: 'userEnteredFormat(textFormat)'
            }
        },
        // TOTAL column (F) - Bold
        {
            repeatCell: {
                range: { sheetId, startRowIndex: 2, endRowIndex: 8, startColumnIndex: 5, endColumnIndex: 6 },
                cell: {
                    userEnteredFormat: {
                        textFormat: { bold: true }
                    }
                },
                fields: 'userEnteredFormat(textFormat)'
            }
        },
        // Auto-resize columns
        {
            autoResizeDimensions: {
                dimensions: { sheetId, dimension: 'COLUMNS', startIndex: 0, endIndex: 6 }
            }
        }
    ];

    await sheets.spreadsheets.batchUpdate({
        spreadsheetId: SPREADSHEET_ID,
        resource: { requests }
    });
}

const {
    parsePOSData,
    parseDoorDashData,
    parseUberEatsData,
    parseGrubhubData
} = require('./utils/parsers');

// Helper function to parse data by source
function parseDataBySource(source, data) {
    switch (source) {
        case 'pos':
            return parsePOSData(data);
        case 'doordash':
            return parseDoorDashData(data);
        case 'ubereats':
            return parseUberEatsData(data);
        case 'grubhub':
            return parseGrubhubData(data);
        default:
            throw new Error('Unknown source');
    }
}

// Parse endpoint - just parses data without writing to sheet
app.post('/api/parse', async (req, res) => {
    try {
        const { data, source } = req.body;

        const parsedData = parseDataBySource(source, data);
        console.log(`Parsed data for ${source}:`, parsedData);

        res.json({
            success: true,
            data: parsedData
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// Submit all endpoint - writes all data to sheet at once
app.post('/api/submit-all', async (req, res) => {
    try {
        const { month, data } = req.body;

        if (!month) {
            throw new Error('Month is required');
        }

        const sheets = await getSheets();

        // Setup sheet structure first (headers, formulas, formatting)
        await setupSheetStructure(sheets, month);

        // Write data for each source that has data
        const sources = ['pos', 'doordash', 'ubereats', 'grubhub'];
        const writtenSources = [];

        for (const source of sources) {
            if (data[source]) {
                await writeToSheet(sheets, month, source, data[source]);
                writtenSources.push(source);
                console.log(`Written ${source} data to ${month}`);
            }
        }

        console.log(`Completed writing to sheet "${month}": ${writtenSources.join(', ')}`);

        res.json({
            success: true,
            message: `Data written to ${month} successfully`,
            sources: writtenSources
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// Feature generation endpoint
app.post('/api/generate-feature', async (req, res) => {
    try {
        const { description, featureId, featureName, refinement, previousCode } = req.body;

        if (!anthropic) {
            return res.status(500).json({
                success: false,
                message: 'Claude API key not configured. Please add ANTHROPIC_API_KEY to your .env file.'
            });
        }

        if (!description || !featureId || !featureName) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: description, featureId, or featureName'
            });
        }

        // Load feature template
        const featureTemplate = require('./utils/feature-template.js');

        // Build the prompt
        let prompt = `You are a JavaScript developer creating a feature module for a Business Operations Hub application.

The application uses a feature registry system where features are self-contained modules that register themselves.

Here is the feature template structure to follow:

${featureTemplate}

User Request: ${description}

Feature Details:
- Feature ID: ${featureId}
- Display Name: ${featureName}

Requirements:
1. Follow the template structure exactly
2. Replace placeholders ([FEATURE_ID], [FEATURE_NAME], etc.) with actual values
3. Implement the feature based on the user's description
4. Use modern JavaScript (ES6+)
5. Include proper error handling
6. Add helpful comments
7. Make sure the HTML uses appropriate styling classes (feature-module, button-row, form-section, etc.)
8. Use localStorage for data persistence if needed
9. Include formatCurrency helper if dealing with money
10. Make the feature fully functional and self-contained

`;

        if (refinement && previousCode) {
            prompt += `\nThis is a refinement request. Here is the previous code:\n\n${previousCode}\n\nPlease improve or modify it based on the updated description above.`;
        }

        prompt += '\n\nGenerate ONLY the JavaScript code for this feature module. Do not include any explanations or markdown formatting - just the raw JavaScript code.';

        console.log('Calling Claude API for feature generation...');

        const message = await anthropic.messages.create({
            model: 'claude-sonnet-4-5-20250929',
            max_tokens: 4096,
            messages: [{
                role: 'user',
                content: prompt
            }]
        });

        // Extract the generated code
        let generatedCode = message.content[0].text;

        // Clean up any markdown code blocks if present
        generatedCode = generatedCode
            .replace(/^```javascript\s*/i, '')
            .replace(/^```js\s*/i, '')
            .replace(/^```\s*/, '')
            .replace(/```\s*$/, '')
            .trim();

        console.log('Feature generated successfully');

        res.json({
            success: true,
            code: generatedCode,
            featureId,
            featureName
        });

    } catch (error) {
        console.error('Feature generation error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to generate feature'
        });
    }
});

// Save generated feature endpoint
app.post('/api/save-feature', async (req, res) => {
    try {
        const { featureId, code } = req.body;

        if (!featureId || !code) {
            return res.status(400).json({
                success: false,
                message: 'Missing featureId or code'
            });
        }

        // Validate featureId
        if (!/^[a-z0-9-]+$/.test(featureId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid featureId. Use lowercase letters, numbers, and hyphens only.'
            });
        }

        // Create feature directory
        const featureDir = path.join(__dirname, 'public', 'features', featureId);
        await fs.mkdir(featureDir, { recursive: true });

        // Write feature file
        const featureFile = path.join(featureDir, `${featureId}.js`);
        await fs.writeFile(featureFile, code, 'utf8');

        // Update index.html to include the new feature
        const indexPath = path.join(__dirname, 'public', 'index.html');
        let indexHtml = await fs.readFile(indexPath, 'utf8');

        const scriptTag = `<script src="features/${featureId}/${featureId}.js"></script>`;

        // Check if script tag already exists
        if (!indexHtml.includes(scriptTag)) {
            // Add before the main app.js script
            indexHtml = indexHtml.replace(
                '<!-- Main Application -->',
                `${scriptTag}\n\n    <!-- Main Application -->`
            );
            await fs.writeFile(indexPath, indexHtml, 'utf8');
        }

        console.log(`Feature "${featureId}" saved successfully`);

        res.json({
            success: true,
            message: `Feature saved to ${featureFile}`,
            featureId
        });

    } catch (error) {
        console.error('Save feature error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to save feature'
        });
    }
});

// Start server only if run directly (not when required by Electron)
let server;
if (require.main === module) {
    server = app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
        if (!anthropic) {
            console.warn('⚠️  ANTHROPIC_API_KEY not found. Feature generation will not work.');
            console.warn('   Add ANTHROPIC_API_KEY to your .env file to enable AI feature generation.');
        }
    });
} else {
    // When required by Electron, export a function to start the server
    const startServer = () => {
        return new Promise((resolve, reject) => {
            server = app.listen(PORT, () => {
                console.log(`Server running on http://localhost:${PORT}`);
                if (!anthropic) {
                    console.warn('⚠️  ANTHROPIC_API_KEY not found. Feature generation will not work.');
                    console.warn('   Add ANTHROPIC_API_KEY to your .env file to enable AI feature generation.');
                }
                resolve(server);
            }).on('error', reject);
        });
    };
    module.exports = { app, server, startServer };
}

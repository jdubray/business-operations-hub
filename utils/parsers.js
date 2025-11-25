/**
 * Parsers for different revenue sources.
 * Each parser should take raw text and return a standardized object:
 * {
 *   grossSales: number,
 *   taxCollected: number,
 *   netPayout: number, // if available
 *   dateRange: string // if available
 * }
 */

const parsePOSData = (text) => {
    console.log("Parsing POS data...");

    // Helper to extract dollar amount from a string
    const extractAmount = (str) => {
        if (!str) return 0;
        // Remove "negative", "highlight", and other prefixes, then extract the dollar amount
        const match = str.match(/\$[\d,]+\.?\d*/);
        if (!match) return 0;
        const amount = parseFloat(match[0].replace(/[$,]/g, ''));
        // Check if this is a negative value
        if (str.toLowerCase().includes('negative') || str.includes('-$')) {
            return -amount;
        }
        return amount;
    };

    // Split into lines and create a map of label -> value
    const lines = text.split('\n').map(line => line.trim()).filter(line => line);

    // Helper to find value after a label (searches up to 3 lines ahead for the dollar amount)
    const findValueAfterLabel = (labelPattern) => {
        for (let i = 0; i < lines.length; i++) {
            if (lines[i].toLowerCase().includes(labelPattern.toLowerCase())) {
                // Look for dollar amount in next few lines
                for (let j = i + 1; j < Math.min(i + 4, lines.length); j++) {
                    if (lines[j].includes('$')) {
                        return extractAmount(lines[j]);
                    }
                }
            }
        }
        return 0;
    };

    // Extract the values we need
    const grossSales = findValueAfterLabel('Gross Sales');
    const netSales = findValueAfterLabel('Net Sales');
    const serviceCharge = findValueAfterLabel('Service Charge');
    const tips = findValueAfterLabel('Tips');
    const taxCollected = findValueAfterLabel('Taxes & Fees');

    // Taxable revenue = Net Sales + Service Charge (service charge is taxable, tips are not)
    const taxableRevenue = netSales + serviceCharge;

    return {
        grossSales: grossSales,
        netSales: netSales,
        serviceCharge: serviceCharge,
        tips: tips,
        taxableRevenue: taxableRevenue,
        taxCollected: taxCollected,
        source: 'POS'
    };
};

const parseDoorDashData = (text) => {
    console.log("Parsing DoorDash data...");

    // Helper to extract dollar amount from a string
    const extractAmount = (str) => {
        if (!str) return 0;
        const match = str.match(/-?\$[\d,]+\.?\d*/);
        if (!match) return 0;
        // Handle negative amounts (could be -$X or $-X)
        const isNegative = match[0].startsWith('-');
        const amount = parseFloat(match[0].replace(/[-$,]/g, ''));
        return isNegative ? -amount : amount;
    };

    // Split into lines
    const lines = text.split('\n').map(line => line.trim()).filter(line => line);

    // Helper to find value after a label
    const findValueAfterLabel = (labelPattern) => {
        for (let i = 0; i < lines.length; i++) {
            if (lines[i].toLowerCase() === labelPattern.toLowerCase() ||
                lines[i].toLowerCase().startsWith(labelPattern.toLowerCase())) {
                // Look for dollar amount in next few lines
                for (let j = i + 1; j < Math.min(i + 3, lines.length); j++) {
                    if (lines[j].includes('$')) {
                        return extractAmount(lines[j]);
                    }
                }
            }
        }
        return 0;
    };

    // Extract all the values
    const netTotal = findValueAfterLabel('Net total');
    const sales = findValueAfterLabel('Sales');
    const subtotal = findValueAfterLabel('Subtotal');
    const taxSubtotal = findValueAfterLabel('Tax (subtotal)');
    const customerFees = findValueAfterLabel('Customer fees');
    const totalTips = findValueAfterLabel('Total tips');
    const commissionFees = findValueAfterLabel('Commission & fees');
    const commission = findValueAfterLabel('Commission');
    const merchantFees = findValueAfterLabel('Merchant fees');
    const marketingSpend = findValueAfterLabel('Marketing spend');
    const marketingFees = findValueAfterLabel('Marketing fees');
    const customerDiscounts = findValueAfterLabel('Customer discounts');
    const marketingCredit = findValueAfterLabel('Marketing credit');
    const thirdPartyContribution = findValueAfterLabel('Third-party contribution');
    const amendments = findValueAfterLabel('Amendments');
    const errorCharges = findValueAfterLabel('Error charges');
    const adjustments = findValueAfterLabel('Adjustments');

    // Extract transaction count
    const transactionLine = lines.find(line => line.includes('Transactions'));
    const transactions = transactionLine ? parseInt(transactionLine.replace(/[^0-9]/g, '')) : 0;

    // Net Sales (taxable) = Net Total - Tips
    const netSales = netTotal - totalTips;

    return {
        netTotal: netTotal,
        grossSales: sales,
        subtotal: subtotal,
        taxSubtotal: taxSubtotal,
        customerFees: customerFees,
        totalTips: totalTips,
        commissionFees: commissionFees,
        commission: commission,
        merchantFees: merchantFees,
        marketingSpend: marketingSpend,
        marketingFees: marketingFees,
        customerDiscounts: customerDiscounts,
        marketingCredit: marketingCredit,
        thirdPartyContribution: thirdPartyContribution,
        amendments: amendments,
        errorCharges: errorCharges,
        adjustments: adjustments,
        transactions: transactions,
        netSales: netSales,  // Taxable amount (Net Total - Tips)
        taxCollected: 0,     // DoorDash doesn't collect tax for merchant
        source: 'DoorDash'
    };
};

const parseUberEatsData = (text) => {
    console.log("Parsing UberEats data...");

    // Helper to extract dollar amount from a string
    const extractAmount = (str) => {
        if (!str) return 0;
        const match = str.match(/-?\$[\d,]+\.?\d*/);
        if (!match) return 0;
        const isNegative = match[0].startsWith('-');
        const amount = parseFloat(match[0].replace(/[-$,]/g, ''));
        return isNegative ? -amount : amount;
    };

    // Split into lines
    const lines = text.split('\n').map(line => line.trim()).filter(line => line);

    // Helper to find value after a label
    const findValueAfterLabel = (labelPattern) => {
        for (let i = 0; i < lines.length; i++) {
            if (lines[i].toLowerCase() === labelPattern.toLowerCase() ||
                lines[i].toLowerCase().startsWith(labelPattern.toLowerCase())) {
                for (let j = i + 1; j < Math.min(i + 3, lines.length); j++) {
                    if (lines[j].includes('$')) {
                        return extractAmount(lines[j]);
                    }
                }
            }
        }
        return 0;
    };

    // Extract all the values
    const earnings = findValueAfterLabel('Earnings');
    const marketing = findValueAfterLabel('Marketing');
    const uberFees = findValueAfterLabel('Uber Fees');
    const netOrderErrorAdjustments = findValueAfterLabel('Net Order Error Adjustments');
    const netTaxes = findValueAfterLabel('Net Taxes');
    const totalPayout = findValueAfterLabel('Total payout');
    const tips = findValueAfterLabel('Tips');  // In case tips appear separately

    // Net Sales (taxable) = Total Payout - Tips (if tips are shown separately)
    // If tips aren't shown, we assume they're not included or need clarification
    const netSales = tips ? totalPayout - tips : totalPayout;

    return {
        earnings: earnings,
        marketing: marketing,
        uberFees: uberFees,
        netOrderErrorAdjustments: netOrderErrorAdjustments,
        netTaxes: netTaxes,
        totalPayout: totalPayout,
        tips: tips,
        netSales: netSales,  // Taxable amount
        taxCollected: 0,
        source: 'UberEats'
    };
};

const parseGrubhubData = (text) => {
    console.log("Parsing Grubhub data...");

    // Helper to extract dollar amount from a string
    const extractAmount = (str) => {
        if (!str) return 0;
        const match = str.match(/-?\$[\d,]+\.?\d*/);
        if (!match) return 0;
        const isNegative = match[0].startsWith('-');
        const amount = parseFloat(match[0].replace(/[-$,]/g, ''));
        return isNegative ? -amount : amount;
    };

    // Grubhub data is tab-separated with header row and data row
    const lines = text.split('\n').map(line => line.trim()).filter(line => line);

    if (lines.length < 2) {
        console.log("Grubhub data requires header and data rows");
        return { source: 'Grubhub', error: 'Invalid format' };
    }

    // Parse header and data (tab-separated)
    const headers = lines[0].split('\t').map(h => h.trim().toLowerCase());
    const values = lines[1].split('\t').map(v => v.trim());

    // Create a map of header -> value
    const data = {};
    headers.forEach((header, index) => {
        data[header] = values[index] || '';
    });

    // Extract all values
    const restaurant = data['restaurant'] || '';
    const subtotal = extractAmount(data['subtotal']);
    const deliveryFee = extractAmount(data['delivery fee']);
    const serviceFee = extractAmount(data['service fee']);
    const tax = extractAmount(data['tax']);
    const tip = extractAmount(data['tip']);
    const restaurantTotal = extractAmount(data['restaurant total']);
    const commission = extractAmount(data['commission']);
    const deliveryCommission = extractAmount(data['delivery commission']);
    const processingFee = extractAmount(data['processing fee']);
    const withheldTax = extractAmount(data['withheld tax']);
    const rewards = extractAmount(data['rewards']);
    const netTotal = extractAmount(data['net total']);

    // Net Sales (taxable) = Net Total - Tip
    const netSales = netTotal - tip;

    return {
        restaurant: restaurant,
        subtotal: subtotal,
        deliveryFee: deliveryFee,
        serviceFee: serviceFee,
        tax: tax,
        tip: tip,
        restaurantTotal: restaurantTotal,
        commission: commission,
        deliveryCommission: deliveryCommission,
        processingFee: processingFee,
        withheldTax: withheldTax,
        rewards: rewards,
        netTotal: netTotal,
        netSales: netSales,  // Taxable amount (Net Total - Tip)
        taxCollected: tax,   // Grubhub shows tax collected
        source: 'Grubhub'
    };
};

module.exports = {
    parsePOSData,
    parseDoorDashData,
    parseUberEatsData,
    parseGrubhubData
};

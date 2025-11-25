# AI Feature Generator

The Feature Generator allows you to create new features for the Business Operations Hub using AI (Claude).

## Setup

1. **Get an Anthropic API key:**
   - Visit https://console.anthropic.com/
   - Create an account or sign in
   - Generate an API key

2. **Add the API key to your `.env` file:**
   ```bash
   ANTHROPIC_API_KEY=sk-ant-your-api-key-here
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Restart the app** (if already running)

## How to Use

1. **Open the Feature Generator:**
   - Launch the app
   - Select "✨ Feature Generator" from the Feature dropdown

2. **Describe your feature:**
   - Enter a detailed description of what you want
   - Example: *"Create an expense tracker where I can log business expenses by category, date, and amount. Show a summary of total expenses by category."*

3. **Set feature details:**
   - **Feature ID**: Automatically generated (e.g., `expense-tracker`)
   - **Display Name**: What appears in the dropdown (e.g., `Expense Tracker`)

4. **Generate:**
   - Click **"Generate Feature"**
   - Wait for AI to generate the code (usually 5-15 seconds)

5. **Review the code:**
   - The generated code appears in the development panel
   - Review it for correctness
   - Use the **Refine** button to improve it if needed

6. **Save & Load:**
   - Click **"Save & Load Feature"**
   - The app will reload
   - Your new feature appears in the dropdown!

## Refinement Workflow

You can iterate on a generated feature:

1. After generating, modify the description
2. Click **"Refine"** instead of "Generate Feature"
3. The AI will improve the existing code based on your new description

## Tips for Good Feature Descriptions

Be specific and detailed:

**Good:**
> "Create a sales dashboard that shows:
> - Total sales for current month
> - Top 5 products by revenue
> - Daily sales trend chart (last 30 days)
> - Comparison to previous month
> Save all data in localStorage"

**Too vague:**
> "Make a dashboard"

## Examples

### Expense Tracker
```
Create an expense tracker where I can:
- Add expenses with category, date, amount, and description
- Categories: Food, Transport, Supplies, Marketing, Other
- View all expenses in a table
- Show total by category
- Filter by date range
- Export to CSV
Store everything in localStorage
```

### Invoice Generator
```
Build an invoice generator that lets me:
- Enter client details (name, email, address)
- Add line items (description, quantity, rate)
- Automatically calculate subtotal, tax (10%), and total
- Generate a printable invoice
- Save invoices in localStorage with invoice numbers
```

### Time Tracker
```
Create a time tracking tool where I can:
- Start/stop a timer for different tasks
- Enter task name and project
- View today's time entries
- Show total time worked today
- Calculate earnings based on hourly rate ($50/hr)
- Export weekly time sheet
```

## Troubleshooting

**"Claude API key not configured"**
- Add `ANTHROPIC_API_KEY` to your `.env` file
- Restart the app

**Feature not appearing after save**
- Hard refresh the browser (Ctrl+Shift+R or Cmd+Shift+R)
- Or close and restart the Electron app

**Generated code has errors**
- Use the "Refine" button with more specific instructions
- Or manually edit the code in `public/features/[feature-id]/[feature-id].js`

**Want to manually edit a feature**
- Find the feature file in `public/features/[feature-id]/`
- Edit the JavaScript file
- Refresh the app to see changes

## API Cost

The Feature Generator uses the Claude API which has a cost:
- **Model**: Claude Sonnet 4.5
- **Cost**: ~$0.015 per feature generation
- **Max tokens**: 4096

Refinements cost the same as initial generations.

## Advanced: Manual Feature Creation

You can also create features manually without the generator:

1. Create `public/features/my-feature/my-feature.js`
2. Follow the template in `utils/feature-template.js`
3. Add `<script src="features/my-feature/my-feature.js"></script>` to `index.html`
4. Refresh the app

The generator is just a convenience tool - you always have full control!

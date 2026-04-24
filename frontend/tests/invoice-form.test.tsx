import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { InvoiceForm } from '@/components/invoice/invoice-form';

// Mock Next's useRouter — the form calls router.push() on success.
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    back: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    refresh: vi.fn(),
  }),
}));

function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('InvoiceForm', () => {
  beforeEach(() => {
    // Silence noisy lightweight-charts-adjacent warnings, not related to form.
  });
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('disables the submit button until valid fields + a line item are present', async () => {
    const user = userEvent.setup();
    renderWithClient(<InvoiceForm />);

    const submit = screen.getByRole('button', { name: /create invoice/i });
    expect(submit).toBeDisabled();

    // Fill text fields but still no line items — submit stays disabled
    await user.type(screen.getByLabelText(/customer name/i), 'Alice');
    await user.type(screen.getByLabelText(/salesperson/i), 'Bob');

    expect(submit).toBeDisabled();
  });

  it('adds a line item row when the "Add first line" button is clicked', async () => {
    const user = userEvent.setup();
    renderWithClient(<InvoiceForm />);

    // Before: no quantity input
    expect(screen.queryByLabelText(/quantity/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add first line/i }));

    // After: quantity input exists
    expect(screen.getByLabelText(/quantity/i)).toBeInTheDocument();
  });

  it('renders empty-state prompting the user to add a line item', () => {
    renderWithClient(<InvoiceForm />);
    expect(screen.getByText(/no line items yet/i)).toBeInTheDocument();
  });
});

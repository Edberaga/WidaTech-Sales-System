'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { CreateInvoiceInputSchema, type CreateInvoiceInput, type Product } from '@widatech/shared';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Receipt, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { createInvoice } from '@/lib/api';
import { formatCurrency, formatDateInput } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ProductAutocomplete } from './product-autocomplete';

type ProductCache = Record<string, Product>;
type FormValues = z.input<typeof CreateInvoiceInputSchema>;

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-destructive">{message}</p>;
}

export function InvoiceForm() {
  const router = useRouter();
  const [productCache, setProductCache] = useState<ProductCache>({});

  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isValid, isSubmitting },
  } = useForm<FormValues, unknown, CreateInvoiceInput>({
    resolver: zodResolver(CreateInvoiceInputSchema),
    mode: 'onChange',
    defaultValues: {
      date: new Date(),
      customerName: '',
      salespersonName: '',
      notes: '',
      items: [],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  // react-hook-form's watch() intentionally returns live values each render and
  // can't be memoized by React Compiler. The re-render behavior is what we want here.
  // eslint-disable-next-line react-hooks/incompatible-library
  const watchedItems = watch('items');
  const total = fields.reduce((sum, field, idx) => {
    const product = productCache[field.id];
    const quantity = Number(watchedItems?.[idx]?.quantity ?? 0);
    return sum + (product?.price ?? 0) * quantity;
  }, 0);

  const mutation = useMutation({
    mutationFn: createInvoice,
    onSuccess: (invoice) => {
      toast.success('Invoice created', {
        description: `${invoice.customerName} · ${formatCurrency(invoice.totalAmount)}`,
      });
      router.push('/invoices');
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      toast.error('Failed to create invoice', { description: msg });
    },
  });

  const handleAddLine = useCallback(() => {
    append({ productId: '', quantity: 1 });
  }, [append]);

  const handleRemoveLine = useCallback(
    (index: number, fieldId: string) => {
      remove(index);
      setProductCache((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    },
    [remove],
  );

  const handleProductSelect = (index: number, fieldId: string, product: Product) => {
    setProductCache((prev) => ({ ...prev, [fieldId]: product }));
    setValue(`items.${index}.productId`, product.id, {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const onSubmit = handleSubmit((data) => {
    mutation.mutate(data);
  });

  const canSubmit = isValid && fields.length > 0 && !isSubmitting && !mutation.isPending;

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Invoice details</CardTitle>
          <CardDescription>Who, when, and any internal notes.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <div>
            <Label htmlFor="date">Invoice date</Label>
            <Controller
              control={control}
              name="date"
              render={({ field }) => (
                <Input
                  id="date"
                  type="date"
                  value={field.value instanceof Date ? formatDateInput(field.value) : ''}
                  onChange={(e) => field.onChange(new Date(e.target.value))}
                  className="mt-1.5"
                />
              )}
            />
            <FieldError message={errors.date?.message} />
          </div>

          <div className="md:row-span-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add any internal notes visible to staff only."
              rows={4}
              className="mt-1.5"
              {...register('notes')}
            />
            <FieldError message={errors.notes?.message} />
          </div>

          <div>
            <Label htmlFor="customerName">Customer name</Label>
            <Input
              id="customerName"
              placeholder="e.g. Budi Santoso"
              className="mt-1.5"
              {...register('customerName')}
            />
            <FieldError message={errors.customerName?.message} />
          </div>

          <div>
            <Label htmlFor="salespersonName">Salesperson</Label>
            <Input
              id="salespersonName"
              placeholder="e.g. Siti Rahayu"
              className="mt-1.5"
              {...register('salespersonName')}
            />
            <FieldError message={errors.salespersonName?.message} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Line items</CardTitle>
            <CardDescription>Add products and quantities for this invoice.</CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleAddLine}>
            <Plus className="h-4 w-4" />
            Add line
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {fields.length === 0 && (
            <div className="rounded-lg border border-dashed p-8 text-center">
              <Receipt className="mx-auto h-8 w-8 text-muted-foreground/60" />
              <p className="mt-3 text-sm text-muted-foreground">
                No line items yet. Add one to begin.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={handleAddLine}
              >
                <Plus className="h-4 w-4" />
                Add first line
              </Button>
            </div>
          )}

          <AnimatePresence initial={false} mode="popLayout">
            {fields.map((field, index) => {
              const product = productCache[field.id];
              const quantity = Number(watchedItems?.[index]?.quantity ?? 0);
              const lineTotal = (product?.price ?? 0) * quantity;
              const itemError = errors.items?.[index];

              return (
                <motion.div
                  key={field.id}
                  layout
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="rounded-lg border bg-card p-4"
                >
                  <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_128px_auto]">
                    <div>
                      <Label className="text-xs uppercase tracking-wide text-muted-foreground">
                        Product
                      </Label>
                      <div className="mt-1.5">
                        <ProductAutocomplete
                          selected={product ?? null}
                          onSelect={(p) => handleProductSelect(index, field.id, p)}
                          hasError={Boolean(itemError?.productId)}
                        />
                      </div>
                      <FieldError message={itemError?.productId?.message} />
                    </div>
                    <div>
                      <Label
                        htmlFor={`items.${index}.quantity`}
                        className="text-xs uppercase tracking-wide text-muted-foreground"
                      >
                        Quantity
                      </Label>
                      <Input
                        id={`items.${index}.quantity`}
                        type="number"
                        min={1}
                        className="mt-1.5 font-mono"
                        {...register(`items.${index}.quantity`, { valueAsNumber: true })}
                      />
                      <FieldError message={itemError?.quantity?.message} />
                    </div>
                    <div className="flex items-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveLine(index, field.id)}
                        aria-label={`Remove line ${index + 1}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {product && (
                    <div className="mt-3 flex items-center justify-between border-t pt-3 text-sm">
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <Minus className="h-3 w-3" />
                        Unit price:{' '}
                        <span className="font-mono">{formatCurrency(product.price)}</span>
                      </span>
                      <span className="font-mono font-medium">{formatCurrency(lineTotal)}</span>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>

          <FieldError message={errors.items?.message || errors.items?.root?.message} />
        </CardContent>
      </Card>

      <div className="sticky bottom-4 z-10">
        <Card className="border-foreground/10 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-background/80">
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                Total ({fields.length} line{fields.length === 1 ? '' : 's'})
              </p>
              <p className="mt-0.5 font-mono text-2xl font-semibold tracking-tight">
                {formatCurrency(total)}
              </p>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={() => router.back()}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!canSubmit}
                className={cn('min-w-[10rem]', mutation.isPending && 'animate-pulse')}
              >
                {mutation.isPending ? 'Creating...' : 'Create invoice'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      <Separator className="opacity-0" />
    </form>
  );
}

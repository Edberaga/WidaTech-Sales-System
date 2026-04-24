'use client';

import type { Product } from '@widatech/shared';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronsUpDown, Package } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { searchProducts } from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { useDebouncedValue } from '@/lib/hooks';
import { cn } from '@/lib/utils';

interface ProductAutocompleteProps {
  selected: Product | null;
  onSelect: (product: Product) => void;
  hasError?: boolean;
}

export function ProductAutocomplete({ selected, onSelect, hasError }: ProductAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 300);

  const { data: results = [], isLoading } = useQuery({
    queryKey: ['products', debouncedQuery],
    queryFn: () => searchProducts(debouncedQuery),
    enabled: debouncedQuery.trim().length > 0,
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        role="combobox"
        aria-expanded={open}
        aria-invalid={hasError ? true : undefined}
        className={cn(
          buttonVariants({ variant: 'outline' }),
          'w-full justify-between h-auto py-2.5 font-normal',
          hasError && 'border-destructive',
          !selected && 'text-muted-foreground',
        )}
      >
        {selected ? (
          <span className="flex items-center gap-3 min-w-0">
            <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-md bg-muted">
              <Image
                src={selected.imageUrl}
                alt={selected.name}
                fill
                sizes="32px"
                className="object-cover"
              />
            </span>
            <span className="truncate text-left">{selected.name}</span>
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Search products...
          </span>
        )}
        <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
      </PopoverTrigger>
      <PopoverContent className="w-[min(30rem,calc(100vw-2rem))] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Type a product name..."
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            {query.trim().length === 0 ? (
              <CommandEmpty>Start typing to search the catalog.</CommandEmpty>
            ) : isLoading ? (
              <CommandEmpty>Searching...</CommandEmpty>
            ) : results.length === 0 ? (
              <CommandEmpty>No products match &quot;{query}&quot;.</CommandEmpty>
            ) : (
              <CommandGroup heading={`${results.length} result${results.length === 1 ? '' : 's'}`}>
                {results.map((product) => {
                  const isSelected = selected?.id === product.id;
                  return (
                    <CommandItem
                      key={product.id}
                      value={product.id}
                      onSelect={() => {
                        onSelect(product);
                        setOpen(false);
                        setQuery('');
                      }}
                      className="flex items-center gap-3 py-2.5"
                    >
                      <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-muted">
                        <Image
                          src={product.imageUrl}
                          alt={product.name}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block truncate text-sm font-medium">{product.name}</span>
                        <span className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="font-mono">{formatCurrency(product.price)}</span>
                          <Badge variant="secondary" className="font-mono text-[10px]">
                            stock {product.stock}
                          </Badge>
                        </span>
                      </span>
                      <Check className={cn('h-4 w-4', isSelected ? 'opacity-100' : 'opacity-0')} />
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

import { usePage } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import {
    HandCoins,
    History,
    House,
    Package,
    ReceiptText,
    ShoppingBasket,
    Store,
    Tags,
    Users,
    WashingMachine,
} from 'lucide-react';
import { dashboard, history } from '@/routes';
import { index as customers } from '@/routes/customers';
import { index as laundry } from '@/routes/laundry';
import { index as prices } from '@/routes/laundry/prices';
import { index as products } from '@/routes/products';
import { create, index as sales } from '@/routes/sales';
import { index as staff } from '@/routes/staff';
import { index as stores } from '@/routes/stores';

export type NavigationItem = {
    title: string;
    href: { url: string; method: 'get' };
    icon: LucideIcon;
    count?: number;
    /** Has a tab at the bottom of a phone. The others are on the More page. */
    isTab?: boolean;
};

/** The pages that the person who is logged in can open. */
export function useNavigation() {
    const { props, url } = usePage();
    const { role, store } = props.auth.user;
    const isLaundry = store?.type === 'laundry';
    const items: NavigationItem[] =
        role === 'owner'
            ? [{ title: 'Stores', href: stores(), icon: Store, isTab: true }]
            : [
                  isLaundry
                      ? {
                            title: 'Labada',
                            href: laundry(),
                            icon: WashingMachine,
                            isTab: true,
                        }
                      : {
                            title: 'Home',
                            href: dashboard(),
                            icon: House,
                            isTab: true,
                        },
                  {
                      title: 'Benta',
                      href: create(),
                      icon: ShoppingBasket,
                      isTab: true,
                  },
                  {
                      title: 'Paninda',
                      href: products(),
                      icon: Package,
                      count: props.restockCount,
                      isTab: true,
                  },
                  {
                      title: 'Utang',
                      href: customers(),
                      icon: HandCoins,
                      isTab: true,
                  },
                  { title: 'Sales', href: sales(), icon: ReceiptText },
                  { title: 'History', href: history(), icon: History },
                  ...(role === 'admin' && isLaundry
                      ? [{ title: 'Prices', href: prices(), icon: Tags }]
                      : []),
                  ...(role === 'admin'
                      ? [{ title: 'Staff', href: staff(), icon: Users }]
                      : []),
              ];
    // The longest address wins, because "/sales/create" also starts with "/sales".
    const current = items
        .filter(({ href }) => url.startsWith(href.url))
        .sort((a, b) => b.href.url.length - a.href.url.length)
        .at(0);

    return { items, current };
}

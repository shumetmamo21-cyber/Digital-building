// The products of a shop in the order in which people look for them: "Pot 2" stands before "Pot 10".
import { productsOf } from './products.js';

const order = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
export const shelf = (db, shopId) => productsOf(db, shopId).sort((a, b) => order.compare(a.name, b.name) || a.id - b.id);

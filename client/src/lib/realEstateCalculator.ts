const nonNegative = (value: number) => Number.isFinite(value) ? Math.max(0, value) : 0;

export type AdministrationScope = "de-plaza" | "otras-plazas";

const administrationRates: Record<AdministrationScope, number> = {
  "de-plaza": 10,
  "otras-plazas": 15,
};

export function calculateSale(price: number, buyerPercent: number, sellerPercent: number, ivaPercent: number) {
  const saleValue = nonNegative(price);
  const buyerRate = nonNegative(buyerPercent);
  const sellerRate = nonNegative(sellerPercent);
  const ivaRate = nonNegative(ivaPercent);
  const buyerCommission = saleValue * buyerRate / 100;
  const sellerCommission = saleValue * sellerRate / 100;
  const buyerIva = buyerCommission * ivaRate / 100;
  const sellerIva = sellerCommission * ivaRate / 100;
  return {
    saleValue,
    buyerRate,
    sellerRate,
    ivaRate,
    buyerCommission,
    sellerCommission,
    totalCommission: buyerCommission + sellerCommission,
    buyerIva,
    sellerIva,
    totalIva: buyerIva + sellerIva,
    buyerTotal: buyerCommission + buyerIva,
    sellerTotal: sellerCommission + sellerIva,
    sellerNet: saleValue - sellerCommission - sellerIva,
  };
}

export function calculateRent(monthlyRent: number, termMonths: number, commissionPercent: number, ivaPercent: number) {
  const initialRent = nonNegative(monthlyRent);
  const months = nonNegative(termMonths);
  const commissionRate = nonNegative(commissionPercent);
  const ivaRate = nonNegative(ivaPercent);
  const contractBase = initialRent * months;
  const commission = contractBase * commissionRate / 100;
  const iva = commission * ivaRate / 100;
  return {
    initialRent,
    months,
    commissionRate,
    ivaRate,
    contractBase,
    commission,
    iva,
    tenantTotal: commission + iva,
  };
}

export function calculateAdministration(amountCollected: number, scope: AdministrationScope, ivaPercent: number) {
  const collected = nonNegative(amountCollected);
  const managementRate = administrationRates[scope];
  const ivaRate = nonNegative(ivaPercent);
  const fee = collected * managementRate / 100;
  const iva = fee * ivaRate / 100;
  return {
    amountCollected: collected,
    scope,
    managementRate,
    ivaRate,
    fee,
    iva,
    total: fee + iva,
  };
}

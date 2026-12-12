import type { DocumentType } from "@prisma/client";
import type { Tx } from "@/lib/db/tenant";

export const DEFAULT_PREFIXES: Record<DocumentType, string> = {
  QUOTE: "QUO-",
  INVOICE: "INV-",
  CASH_SALE: "SAL-",
  CREDIT_NOTE: "CN-",
  CUSTOMER_RECEIPT: "RCT-",
  PURCHASE_ORDER: "PO-",
  GOODS_RECEIPT: "GRN-",
  SUPPLIER_BILL: "BILL-",
  SUPPLIER_PAYMENT: "PAY-",
  EXPENSE: "EXP-",
  STOCK_ADJUSTMENT: "ADJ-",
  STOCK_TRANSFER: "TRF-",
  TILL_SESSION: "TILL-",
  MONEY_TRANSFER: "MT-",
  EQUITY_TRANSACTION: "EQ-",
  JOURNAL: "JE-",
};

/**
 * Takes the next number for a document type. The UPDATE locks the sequence row until the
 * surrounding transaction ends, so concurrent postings queue up and a rolled-back posting
 * releases its number: numbers are gap-free and never reused.
 * Must be called inside the posting transaction.
 */
export async function nextDocumentNumber(tx: Tx, businessId: string, type: DocumentType): Promise<string> {
  const rows = await tx.$queryRaw<{ prefix: string; n: number; padding: number }[]>`
    UPDATE "DocumentSequence"
       SET "nextNumber" = "nextNumber" + 1
     WHERE "businessId" = ${businessId}::uuid AND "documentType" = ${type}::"DocumentType"
     RETURNING prefix, "nextNumber" - 1 AS n, padding`;
  const row = rows[0];
  if (!row) throw new Error(`No document sequence for ${type} in business ${businessId}`);
  return `${row.prefix}${String(row.n).padStart(row.padding, "0")}`;
}

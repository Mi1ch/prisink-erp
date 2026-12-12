-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "MembershipRole" AS ENUM ('OWNER', 'MANAGER', 'CASHIER', 'ACCOUNTANT');

-- CreateEnum
CREATE TYPE "MembershipStatus" AS ENUM ('ACTIVE', 'DEACTIVATED');

-- CreateEnum
CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REVOKED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "TaxRegime" AS ENUM ('VAT', 'TURNOVER_TAX', 'NONE');

-- CreateEnum
CREATE TYPE "PriceEntryMode" AS ENUM ('TAX_INCLUSIVE', 'TAX_EXCLUSIVE');

-- CreateEnum
CREATE TYPE "TaxKind" AS ENUM ('VAT_STANDARD', 'VAT_ZERO_RATED', 'VAT_EXEMPT', 'TURNOVER_TAX');

-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('QUOTE', 'INVOICE', 'CASH_SALE', 'CREDIT_NOTE', 'CUSTOMER_RECEIPT', 'PURCHASE_ORDER', 'GOODS_RECEIPT', 'SUPPLIER_BILL', 'SUPPLIER_PAYMENT', 'EXPENSE', 'STOCK_ADJUSTMENT', 'STOCK_TRANSFER', 'TILL_SESSION', 'MONEY_TRANSFER', 'EQUITY_TRANSACTION', 'JOURNAL');

-- CreateEnum
CREATE TYPE "PostingStatus" AS ENUM ('POSTED', 'VOID');

-- CreateEnum
CREATE TYPE "ProductType" AS ENUM ('STOCK', 'SERVICE');

-- CreateEnum
CREATE TYPE "StockMovementType" AS ENUM ('OPENING', 'PURCHASE_RECEIPT', 'SALE', 'SALE_RETURN', 'ADJUSTMENT', 'TRANSFER_OUT', 'TRANSFER_IN', 'REVERSAL');

-- CreateEnum
CREATE TYPE "AdjustmentReason" AS ENUM ('OPENING_STOCK', 'DAMAGED', 'EXPIRED', 'COUNT_CORRECTION', 'THEFT', 'OTHER');

-- CreateEnum
CREATE TYPE "SalesDocumentType" AS ENUM ('QUOTE', 'INVOICE', 'CASH_SALE', 'CREDIT_NOTE');

-- CreateEnum
CREATE TYPE "SalesDocumentStatus" AS ENUM ('DRAFT', 'ISSUED', 'PARTIALLY_PAID', 'PAID', 'CONVERTED', 'VOID');

-- CreateEnum
CREATE TYPE "FiscalStatus" AS ENUM ('NOT_REQUIRED', 'PENDING', 'SUBMITTED', 'ACCEPTED', 'FAILED');

-- CreateEnum
CREATE TYPE "TillSessionStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "TillCashEventType" AS ENUM ('CASH_DROP', 'FLOAT_TOP_UP');

-- CreateEnum
CREATE TYPE "ApprovalType" AS ENUM ('DISCOUNT_OVER_LIMIT', 'PRICE_OVERRIDE', 'CREDIT_LIMIT_EXCEEDED', 'VOID_DOCUMENT', 'SALES_RETURN', 'NEGATIVE_STOCK');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PurchaseOrderStatus" AS ENUM ('DRAFT', 'SENT', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "SupplierBillStatus" AS ENUM ('POSTED', 'PARTIALLY_PAID', 'PAID', 'VOID');

-- CreateEnum
CREATE TYPE "RecurrenceInterval" AS ENUM ('WEEKLY', 'MONTHLY');

-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE');

-- CreateEnum
CREATE TYPE "SystemAccount" AS ENUM ('ACCOUNTS_RECEIVABLE', 'INVENTORY', 'ACCOUNTS_PAYABLE', 'GOODS_RECEIVED_NOT_BILLED', 'VAT_OUTPUT', 'VAT_INPUT', 'TURNOVER_TAX_PAYABLE', 'OWNERS_EQUITY', 'OWNERS_DRAWINGS', 'OPENING_BALANCE_EQUITY', 'RETAINED_EARNINGS', 'SALES_REVENUE', 'SALES_RETURNS', 'DISCOUNTS_GIVEN', 'COST_OF_GOODS_SOLD', 'STOCK_SHRINKAGE', 'CASH_OVER_SHORT', 'PAYMENT_CHARGES', 'CUSTOMER_CREDIT');

-- CreateEnum
CREATE TYPE "JournalSourceType" AS ENUM ('SALES_DOCUMENT', 'CUSTOMER_PAYMENT', 'GOODS_RECEIPT', 'SUPPLIER_BILL', 'SUPPLIER_PAYMENT', 'EXPENSE', 'STOCK_ADJUSTMENT', 'TILL_SESSION', 'TILL_CASH_EVENT', 'MONEY_TRANSFER', 'EQUITY_TRANSACTION', 'OPENING_BALANCE', 'MANUAL', 'YEAR_END_CLOSE');

-- CreateEnum
CREATE TYPE "MoneyAccountKind" AS ENUM ('CASH', 'MOBILE_MONEY', 'BANK', 'CARD');

-- CreateEnum
CREATE TYPE "EquityTransactionType" AS ENUM ('CAPITAL_INJECTION', 'DRAWING');

-- CreateEnum
CREATE TYPE "ReconciliationStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "AuditActorType" AS ENUM ('USER', 'PLATFORM_ADMIN', 'SYSTEM');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'VOID', 'APPROVE', 'REJECT', 'LOCK_PERIOD', 'CLOSE_YEAR', 'TENANT_ACCESS');

-- CreateEnum
CREATE TYPE "IdempotencyStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('TRIALING', 'ACTIVE', 'GRACE', 'READ_ONLY', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "ModuleCode" AS ENUM ('CORE', 'SALES', 'INVENTORY', 'PURCHASES', 'EXPENSES', 'ACCOUNTING');

-- CreateEnum
CREATE TYPE "SubscriptionModuleSource" AS ENUM ('CORE', 'BUNDLE', 'ADD_ON', 'TRIAL');

-- CreateEnum
CREATE TYPE "SubscriptionInvoiceLineKind" AS ENUM ('BUNDLE', 'MODULE', 'EXTRA_USERS', 'TERM_DISCOUNT', 'MANUAL_DISCOUNT', 'PRORATION');

-- CreateEnum
CREATE TYPE "SubscriptionInvoiceStatus" AS ENUM ('OPEN', 'PAID', 'VOID');

-- CreateEnum
CREATE TYPE "ProviderPaymentStatus" AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PaymentChannel" AS ENUM ('MTN_MOMO', 'AIRTEL_MONEY', 'CARD', 'MANUAL');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "phone" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,
    "activeBusinessId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Business" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "tradingName" TEXT,
    "tpin" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "industry" TEXT,
    "logoKey" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'ZMW',
    "timezone" TEXT NOT NULL DEFAULT 'Africa/Lusaka',
    "taxRegime" "TaxRegime" NOT NULL,
    "priceEntryMode" "PriceEntryMode" NOT NULL DEFAULT 'TAX_INCLUSIVE',
    "financialYearStartMonth" INTEGER NOT NULL DEFAULT 1,
    "lastActivityAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Business_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessSettings" (
    "businessId" UUID NOT NULL,
    "allowNegativeStock" BOOLEAN NOT NULL DEFAULT false,
    "expiryWarningDays" INTEGER NOT NULL DEFAULT 60,
    "receiptFooter" TEXT,
    "lockedThrough" DATE,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessSettings_pkey" PRIMARY KEY ("businessId")
);

-- CreateTable
CREATE TABLE "Membership" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "MembershipRole" NOT NULL,
    "status" "MembershipStatus" NOT NULL DEFAULT 'ACTIVE',
    "allLocations" BOOLEAN NOT NULL DEFAULT true,
    "approvalPinHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Membership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MembershipLocation" (
    "businessId" UUID NOT NULL,
    "membershipId" UUID NOT NULL,
    "locationId" UUID NOT NULL,

    CONSTRAINT "MembershipLocation_pkey" PRIMARY KEY ("membershipId","locationId")
);

-- CreateTable
CREATE TABLE "Invitation" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "role" "MembershipRole" NOT NULL,
    "allLocations" BOOLEAN NOT NULL DEFAULT true,
    "locationIds" UUID[],
    "tokenHash" TEXT NOT NULL,
    "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
    "invitedById" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RolePolicy" (
    "businessId" UUID NOT NULL,
    "role" "MembershipRole" NOT NULL,
    "maxDiscountPercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "canOverridePrice" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "RolePolicy_pkey" PRIMARY KEY ("businessId","role")
);

-- CreateTable
CREATE TABLE "DocumentSequence" (
    "businessId" UUID NOT NULL,
    "documentType" "DocumentType" NOT NULL,
    "prefix" TEXT NOT NULL,
    "nextNumber" INTEGER NOT NULL DEFAULT 1,
    "padding" INTEGER NOT NULL DEFAULT 6,

    CONSTRAINT "DocumentSequence_pkey" PRIMARY KEY ("businessId","documentType")
);

-- CreateTable
CREATE TABLE "IdempotencyKey" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "status" "IdempotencyStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "resultType" TEXT,
    "resultId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "IdempotencyKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "businessId" UUID,
    "actorType" "AuditActorType" NOT NULL,
    "actorUserId" TEXT,
    "action" "AuditAction" NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "reason" TEXT,
    "before" JSONB,
    "after" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StoredFile" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "storageKey" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "originalName" TEXT,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoredFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Approval" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "type" "ApprovalType" NOT NULL,
    "status" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "requestedById" TEXT NOT NULL,
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "reason" TEXT,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Approval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Location" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Location_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaxRate" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "TaxKind" NOT NULL,
    "rate" DECIMAL(7,4) NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaxRate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductCategory" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "ProductCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "type" "ProductType" NOT NULL DEFAULT 'STOCK',
    "name" TEXT NOT NULL,
    "sku" TEXT,
    "barcode" TEXT,
    "categoryId" UUID,
    "unit" TEXT NOT NULL DEFAULT 'each',
    "sellingPrice" BIGINT NOT NULL,
    "costPrice" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "averageCost" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "taxRateId" UUID NOT NULL,
    "reorderLevel" DECIMAL(14,3),
    "trackBatches" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductUnit" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "factor" DECIMAL(14,3) NOT NULL,
    "sellingPrice" BIGINT NOT NULL,
    "barcode" TEXT,
    "canSell" BOOLEAN NOT NULL DEFAULT true,
    "canPurchase" BOOLEAN NOT NULL DEFAULT true,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductUnit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Batch" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "batchNumber" TEXT NOT NULL,
    "expiryDate" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Batch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockLevel" (
    "businessId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "locationId" UUID NOT NULL,
    "quantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockLevel_pkey" PRIMARY KEY ("businessId","productId","locationId")
);

-- CreateTable
CREATE TABLE "BatchStockLevel" (
    "businessId" UUID NOT NULL,
    "batchId" UUID NOT NULL,
    "locationId" UUID NOT NULL,
    "quantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BatchStockLevel_pkey" PRIMARY KEY ("businessId","batchId","locationId")
);

-- CreateTable
CREATE TABLE "StockMovement" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "type" "StockMovementType" NOT NULL,
    "productId" UUID NOT NULL,
    "locationId" UUID NOT NULL,
    "batchId" UUID,
    "quantity" DECIMAL(14,3) NOT NULL,
    "unitCost" DECIMAL(18,4) NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "salesDocumentLineId" UUID,
    "goodsReceiptLineId" UUID,
    "stockAdjustmentLineId" UUID,
    "stockTransferLineId" UUID,
    "reversesMovementId" UUID,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockAdjustment" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "locationId" UUID NOT NULL,
    "reason" "AdjustmentReason" NOT NULL,
    "note" TEXT,
    "status" "PostingStatus" NOT NULL DEFAULT 'POSTED',
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),
    "voidedById" TEXT,
    "voidReason" TEXT,

    CONSTRAINT "StockAdjustment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockAdjustmentLine" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "adjustmentId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "batchId" UUID,
    "quantityChange" DECIMAL(14,3) NOT NULL,
    "unitCost" DECIMAL(18,4) NOT NULL,

    CONSTRAINT "StockAdjustmentLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockTransfer" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "fromLocationId" UUID NOT NULL,
    "toLocationId" UUID NOT NULL,
    "note" TEXT,
    "status" "PostingStatus" NOT NULL DEFAULT 'POSTED',
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),
    "voidedById" TEXT,
    "voidReason" TEXT,

    CONSTRAINT "StockTransfer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockTransferLine" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "transferId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "batchId" UUID,
    "quantity" DECIMAL(14,3) NOT NULL,

    CONSTRAINT "StockTransferLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Customer" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "tpin" TEXT,
    "address" TEXT,
    "creditAllowed" BOOLEAN NOT NULL DEFAULT false,
    "creditLimit" BIGINT,
    "isWalkIn" BOOLEAN NOT NULL DEFAULT false,
    "openingBalance" BIGINT NOT NULL DEFAULT 0,
    "openingBalanceDate" DATE,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesDocument" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "type" "SalesDocumentType" NOT NULL,
    "number" TEXT,
    "status" "SalesDocumentStatus" NOT NULL DEFAULT 'DRAFT',
    "customerId" UUID NOT NULL,
    "locationId" UUID NOT NULL,
    "tillSessionId" UUID,
    "salespersonId" TEXT NOT NULL,
    "issueDate" DATE,
    "dueDate" DATE,
    "validUntil" DATE,
    "priceEntryMode" "PriceEntryMode" NOT NULL,
    "documentDiscount" BIGINT NOT NULL DEFAULT 0,
    "subtotal" BIGINT NOT NULL DEFAULT 0,
    "discountTotal" BIGINT NOT NULL DEFAULT 0,
    "taxTotal" BIGINT NOT NULL DEFAULT 0,
    "total" BIGINT NOT NULL DEFAULT 0,
    "amountAllocated" BIGINT NOT NULL DEFAULT 0,
    "notes" TEXT,
    "convertedFromId" UUID,
    "originalDocumentId" UUID,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "voidedAt" TIMESTAMP(3),
    "voidedById" TEXT,
    "voidReason" TEXT,
    "fiscalStatus" "FiscalStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
    "fiscalInvoiceNumber" TEXT,
    "fiscalSignature" TEXT,
    "fiscalQrPayload" TEXT,
    "fiscalPayload" JSONB,
    "fiscalSubmittedAt" TIMESTAMP(3),
    "fiscalError" TEXT,

    CONSTRAINT "SalesDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesDocumentLine" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "lineNo" INTEGER NOT NULL,
    "productId" UUID NOT NULL,
    "unitId" UUID,
    "description" TEXT NOT NULL,
    "unitName" TEXT NOT NULL,
    "unitFactor" DECIMAL(14,3) NOT NULL DEFAULT 1,
    "quantity" DECIMAL(14,3) NOT NULL,
    "baseQuantity" DECIMAL(14,3) NOT NULL,
    "unitPrice" BIGINT NOT NULL,
    "discountAmount" BIGINT NOT NULL DEFAULT 0,
    "taxKind" "TaxKind" NOT NULL,
    "taxRate" DECIMAL(7,4) NOT NULL,
    "netAmount" BIGINT NOT NULL,
    "taxAmount" BIGINT NOT NULL,
    "grossAmount" BIGINT NOT NULL,
    "unitCost" DECIMAL(18,4),
    "originalLineId" UUID,

    CONSTRAINT "SalesDocumentLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesAllocation" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "targetDocumentId" UUID NOT NULL,
    "paymentId" UUID,
    "creditNoteId" UUID,
    "amount" BIGINT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),

    CONSTRAINT "SalesAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomerPayment" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "number" TEXT,
    "customerId" UUID NOT NULL,
    "paymentMethodId" UUID NOT NULL,
    "moneyAccountId" UUID NOT NULL,
    "tillSessionId" UUID,
    "amount" BIGINT NOT NULL,
    "amountTendered" BIGINT,
    "changeGiven" BIGINT,
    "feeAmount" BIGINT NOT NULL DEFAULT 0,
    "reference" TEXT,
    "isRefund" BOOLEAN NOT NULL DEFAULT false,
    "receivedAt" TIMESTAMP(3) NOT NULL,
    "status" "PostingStatus" NOT NULL DEFAULT 'POSTED',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),
    "voidedById" TEXT,
    "voidReason" TEXT,

    CONSTRAINT "CustomerPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TillSession" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "locationId" UUID NOT NULL,
    "cashMoneyAccountId" UUID NOT NULL,
    "status" "TillSessionStatus" NOT NULL DEFAULT 'OPEN',
    "openedById" TEXT NOT NULL,
    "openedAt" TIMESTAMP(3) NOT NULL,
    "openingFloat" BIGINT NOT NULL,
    "closedById" TEXT,
    "closedAt" TIMESTAMP(3),
    "expectedCash" BIGINT,
    "countedCash" BIGINT,
    "variance" BIGINT,
    "denominationCounts" JSONB,
    "otherTenderTotals" JSONB,
    "closingNote" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,

    CONSTRAINT "TillSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TillCashEvent" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "type" "TillCashEventType" NOT NULL,
    "amount" BIGINT NOT NULL,
    "toMoneyAccountId" UUID,
    "note" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TillCashEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Supplier" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "tpin" TEXT,
    "address" TEXT,
    "openingBalance" BIGINT NOT NULL DEFAULT 0,
    "openingBalanceDate" DATE,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseOrder" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "supplierId" UUID NOT NULL,
    "locationId" UUID NOT NULL,
    "status" "PurchaseOrderStatus" NOT NULL DEFAULT 'DRAFT',
    "orderDate" DATE NOT NULL,
    "expectedDate" DATE,
    "notes" TEXT,
    "total" BIGINT NOT NULL DEFAULT 0,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PurchaseOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseOrderLine" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "purchaseOrderId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "unitId" UUID,
    "unitName" TEXT NOT NULL,
    "unitFactor" DECIMAL(14,3) NOT NULL DEFAULT 1,
    "quantity" DECIMAL(14,3) NOT NULL,
    "baseQuantity" DECIMAL(14,3) NOT NULL,
    "unitCost" DECIMAL(18,4) NOT NULL,
    "quantityReceived" DECIMAL(14,3) NOT NULL DEFAULT 0,

    CONSTRAINT "PurchaseOrderLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GoodsReceipt" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "supplierId" UUID NOT NULL,
    "locationId" UUID NOT NULL,
    "purchaseOrderId" UUID,
    "supplierReference" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "status" "PostingStatus" NOT NULL DEFAULT 'POSTED',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),
    "voidedById" TEXT,
    "voidReason" TEXT,

    CONSTRAINT "GoodsReceipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GoodsReceiptLine" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "goodsReceiptId" UUID NOT NULL,
    "productId" UUID NOT NULL,
    "purchaseOrderLineId" UUID,
    "batchId" UUID,
    "unitId" UUID,
    "unitName" TEXT NOT NULL,
    "unitFactor" DECIMAL(14,3) NOT NULL DEFAULT 1,
    "quantity" DECIMAL(14,3) NOT NULL,
    "baseQuantity" DECIMAL(14,3) NOT NULL,
    "unitCost" DECIMAL(18,4) NOT NULL,

    CONSTRAINT "GoodsReceiptLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierBill" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "supplierInvoiceNumber" TEXT,
    "supplierId" UUID NOT NULL,
    "goodsReceiptId" UUID,
    "billDate" DATE NOT NULL,
    "dueDate" DATE,
    "status" "SupplierBillStatus" NOT NULL DEFAULT 'POSTED',
    "subtotal" BIGINT NOT NULL,
    "taxTotal" BIGINT NOT NULL,
    "total" BIGINT NOT NULL,
    "amountPaid" BIGINT NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),
    "voidedById" TEXT,
    "voidReason" TEXT,

    CONSTRAINT "SupplierBill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierBillLine" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "billId" UUID NOT NULL,
    "productId" UUID,
    "goodsReceiptLineId" UUID,
    "accountId" UUID,
    "unitId" UUID,
    "description" TEXT NOT NULL,
    "unitName" TEXT,
    "unitFactor" DECIMAL(14,3) NOT NULL DEFAULT 1,
    "quantity" DECIMAL(14,3) NOT NULL,
    "unitCost" DECIMAL(18,4) NOT NULL,
    "taxKind" "TaxKind" NOT NULL,
    "taxRate" DECIMAL(7,4) NOT NULL,
    "netAmount" BIGINT NOT NULL,
    "taxAmount" BIGINT NOT NULL,
    "grossAmount" BIGINT NOT NULL,

    CONSTRAINT "SupplierBillLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierPayment" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "supplierId" UUID NOT NULL,
    "paymentMethodId" UUID,
    "moneyAccountId" UUID NOT NULL,
    "amount" BIGINT NOT NULL,
    "feeAmount" BIGINT NOT NULL DEFAULT 0,
    "reference" TEXT,
    "paidAt" TIMESTAMP(3) NOT NULL,
    "status" "PostingStatus" NOT NULL DEFAULT 'POSTED',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),
    "voidedById" TEXT,
    "voidReason" TEXT,

    CONSTRAINT "SupplierPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierPaymentAllocation" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "paymentId" UUID NOT NULL,
    "billId" UUID NOT NULL,
    "amount" BIGINT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),

    CONSTRAINT "SupplierPaymentAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExpenseCategory" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "accountId" UUID NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "ExpenseCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Expense" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "categoryId" UUID NOT NULL,
    "moneyAccountId" UUID NOT NULL,
    "tillSessionId" UUID,
    "recurringExpenseId" UUID,
    "receiptFileId" UUID,
    "payee" TEXT,
    "description" TEXT,
    "amount" BIGINT NOT NULL,
    "taxAmount" BIGINT NOT NULL DEFAULT 0,
    "expenseDate" DATE NOT NULL,
    "status" "PostingStatus" NOT NULL DEFAULT 'POSTED',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),
    "voidedById" TEXT,
    "voidReason" TEXT,

    CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecurringExpense" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "moneyAccountId" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "payee" TEXT,
    "amount" BIGINT NOT NULL,
    "taxAmount" BIGINT NOT NULL DEFAULT 0,
    "interval" "RecurrenceInterval" NOT NULL,
    "dayOfMonth" INTEGER,
    "nextRunDate" DATE NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecurringExpense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LedgerAccount" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "AccountType" NOT NULL,
    "systemKey" "SystemAccount",
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LedgerAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MoneyAccount" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "MoneyAccountKind" NOT NULL,
    "ledgerAccountId" UUID NOT NULL,
    "locationId" UUID,
    "accountNumber" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MoneyAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentMethod" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "moneyAccountId" UUID NOT NULL,
    "isCash" BOOLEAN NOT NULL DEFAULT false,
    "feePercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentMethod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MoneyTransfer" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "fromAccountId" UUID NOT NULL,
    "toAccountId" UUID NOT NULL,
    "amount" BIGINT NOT NULL,
    "feeAmount" BIGINT NOT NULL DEFAULT 0,
    "transferDate" DATE NOT NULL,
    "note" TEXT,
    "status" "PostingStatus" NOT NULL DEFAULT 'POSTED',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),
    "voidedById" TEXT,
    "voidReason" TEXT,

    CONSTRAINT "MoneyTransfer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EquityTransaction" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "type" "EquityTransactionType" NOT NULL,
    "moneyAccountId" UUID NOT NULL,
    "amount" BIGINT NOT NULL,
    "transactionDate" DATE NOT NULL,
    "note" TEXT,
    "status" "PostingStatus" NOT NULL DEFAULT 'POSTED',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),
    "voidedById" TEXT,
    "voidReason" TEXT,

    CONSTRAINT "EquityTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JournalEntry" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "entryDate" DATE NOT NULL,
    "sourceType" "JournalSourceType" NOT NULL,
    "sourceId" UUID,
    "description" TEXT NOT NULL,
    "isManual" BOOLEAN NOT NULL DEFAULT false,
    "reversesEntryId" UUID,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JournalEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JournalLine" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "entryId" UUID NOT NULL,
    "accountId" UUID NOT NULL,
    "debit" BIGINT NOT NULL DEFAULT 0,
    "credit" BIGINT NOT NULL DEFAULT 0,
    "description" TEXT,
    "customerId" UUID,
    "supplierId" UUID,
    "locationId" UUID,
    "reconciliationId" UUID,
    "reconciledAt" TIMESTAMP(3),

    CONSTRAINT "JournalLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reconciliation" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "moneyAccountId" UUID NOT NULL,
    "statementDate" DATE NOT NULL,
    "statementBalance" BIGINT NOT NULL,
    "status" "ReconciliationStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "completedById" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Reconciliation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancialYear" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "closedAt" TIMESTAMP(3),
    "closedById" TEXT,
    "closingEntryId" UUID,

    CONSTRAINT "FinancialYear_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformModule" (
    "code" "ModuleCode" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isCore" BOOLEAN NOT NULL DEFAULT false,
    "requires" "ModuleCode"[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PlatformModule_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "SizeTier" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "includedUsers" INTEGER,
    "includedLocations" INTEGER,
    "extraUserPriceMonthly" BIGINT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SizeTier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModulePrice" (
    "id" UUID NOT NULL,
    "moduleCode" "ModuleCode" NOT NULL,
    "tierId" UUID NOT NULL,
    "priceMonthly" BIGINT NOT NULL,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ModulePrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bundle" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Bundle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BundleModule" (
    "bundleId" UUID NOT NULL,
    "moduleCode" "ModuleCode" NOT NULL,

    CONSTRAINT "BundleModule_pkey" PRIMARY KEY ("bundleId","moduleCode")
);

-- CreateTable
CREATE TABLE "BundlePrice" (
    "id" UUID NOT NULL,
    "bundleId" UUID NOT NULL,
    "tierId" UUID NOT NULL,
    "priceMonthly" BIGINT NOT NULL,
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BundlePrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillingTerm" (
    "months" INTEGER NOT NULL,
    "discountPercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "BillingTerm_pkey" PRIMARY KEY ("months")
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "tierId" UUID NOT NULL,
    "bundleId" UUID,
    "termMonths" INTEGER NOT NULL DEFAULT 1,
    "extraUsers" INTEGER NOT NULL DEFAULT 0,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'TRIALING',
    "trialEndsAt" TIMESTAMP(3),
    "currentPeriodStart" TIMESTAMP(3),
    "currentPeriodEnd" TIMESTAMP(3),
    "graceEndsAt" TIMESTAMP(3),
    "manualDiscountPercent" DECIMAL(5,2),
    "manualDiscountReason" TEXT,
    "scheduledChange" JSONB,
    "suspendedAt" TIMESTAMP(3),
    "suspendedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionModule" (
    "subscriptionId" UUID NOT NULL,
    "moduleCode" "ModuleCode" NOT NULL,
    "source" "SubscriptionModuleSource" NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubscriptionModule_pkey" PRIMARY KEY ("subscriptionId","moduleCode")
);

-- CreateTable
CREATE TABLE "SubscriptionInvoice" (
    "id" UUID NOT NULL,
    "subscriptionId" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "termMonths" INTEGER NOT NULL,
    "subtotal" BIGINT NOT NULL,
    "discountTotal" BIGINT NOT NULL DEFAULT 0,
    "taxAmount" BIGINT NOT NULL DEFAULT 0,
    "total" BIGINT NOT NULL,
    "status" "SubscriptionInvoiceStatus" NOT NULL DEFAULT 'OPEN',
    "dueAt" TIMESTAMP(3) NOT NULL,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubscriptionInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionInvoiceLine" (
    "id" UUID NOT NULL,
    "invoiceId" UUID NOT NULL,
    "kind" "SubscriptionInvoiceLineKind" NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unitAmount" BIGINT NOT NULL,
    "months" INTEGER NOT NULL,
    "amount" BIGINT NOT NULL,

    CONSTRAINT "SubscriptionInvoiceLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionPayment" (
    "id" UUID NOT NULL,
    "subscriptionId" UUID NOT NULL,
    "invoiceId" UUID,
    "provider" TEXT NOT NULL,
    "providerReference" TEXT,
    "channel" "PaymentChannel" NOT NULL,
    "amount" BIGINT NOT NULL,
    "status" "ProviderPaymentStatus" NOT NULL DEFAULT 'PENDING',
    "payerPhone" TEXT,
    "initiatedById" TEXT,
    "rawResponse" JSONB,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SubscriptionPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionReminder" (
    "id" UUID NOT NULL,
    "subscriptionId" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubscriptionReminder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebhookEvent" (
    "id" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "signatureValid" BOOLEAN NOT NULL,
    "payload" JSONB NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "error" TEXT,

    CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformAdmin" (
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlatformAdmin_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "TenantAccessGrant" (
    "id" UUID NOT NULL,
    "adminUserId" TEXT NOT NULL,
    "businessId" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "TenantAccessGrant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Session_token_key" ON "Session"("token");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Account_userId_idx" ON "Account"("userId");

-- CreateIndex
CREATE INDEX "Verification_identifier_idx" ON "Verification"("identifier");

-- CreateIndex
CREATE INDEX "Membership_userId_idx" ON "Membership"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Membership_businessId_id_key" ON "Membership"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Membership_businessId_userId_key" ON "Membership"("businessId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Invitation_tokenHash_key" ON "Invitation"("tokenHash");

-- CreateIndex
CREATE INDEX "Invitation_businessId_email_idx" ON "Invitation"("businessId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "Invitation_businessId_id_key" ON "Invitation"("businessId", "id");

-- CreateIndex
CREATE INDEX "IdempotencyKey_createdAt_idx" ON "IdempotencyKey"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "IdempotencyKey_businessId_key_key" ON "IdempotencyKey"("businessId", "key");

-- CreateIndex
CREATE INDEX "AuditLog_businessId_createdAt_idx" ON "AuditLog"("businessId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_businessId_entityType_entityId_idx" ON "AuditLog"("businessId", "entityType", "entityId");

-- CreateIndex
CREATE UNIQUE INDEX "StoredFile_storageKey_key" ON "StoredFile"("storageKey");

-- CreateIndex
CREATE UNIQUE INDEX "StoredFile_businessId_id_key" ON "StoredFile"("businessId", "id");

-- CreateIndex
CREATE INDEX "Approval_businessId_entityType_entityId_idx" ON "Approval"("businessId", "entityType", "entityId");

-- CreateIndex
CREATE UNIQUE INDEX "Approval_businessId_id_key" ON "Approval"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Location_businessId_id_key" ON "Location"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Location_businessId_name_key" ON "Location"("businessId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "TaxRate_businessId_id_key" ON "TaxRate"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ProductCategory_businessId_id_key" ON "ProductCategory"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ProductCategory_businessId_name_key" ON "ProductCategory"("businessId", "name");

-- CreateIndex
CREATE INDEX "Product_businessId_name_idx" ON "Product"("businessId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Product_businessId_id_key" ON "Product"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Product_businessId_sku_key" ON "Product"("businessId", "sku");

-- CreateIndex
CREATE UNIQUE INDEX "Product_businessId_barcode_key" ON "Product"("businessId", "barcode");

-- CreateIndex
CREATE UNIQUE INDEX "ProductUnit_businessId_id_key" ON "ProductUnit"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ProductUnit_businessId_productId_name_key" ON "ProductUnit"("businessId", "productId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "ProductUnit_businessId_barcode_key" ON "ProductUnit"("businessId", "barcode");

-- CreateIndex
CREATE INDEX "Batch_businessId_expiryDate_idx" ON "Batch"("businessId", "expiryDate");

-- CreateIndex
CREATE UNIQUE INDEX "Batch_businessId_id_key" ON "Batch"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Batch_businessId_productId_batchNumber_key" ON "Batch"("businessId", "productId", "batchNumber");

-- CreateIndex
CREATE INDEX "StockMovement_businessId_productId_locationId_occurredAt_idx" ON "StockMovement"("businessId", "productId", "locationId", "occurredAt");

-- CreateIndex
CREATE INDEX "StockMovement_businessId_occurredAt_idx" ON "StockMovement"("businessId", "occurredAt");

-- CreateIndex
CREATE UNIQUE INDEX "StockMovement_businessId_id_key" ON "StockMovement"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "StockAdjustment_businessId_id_key" ON "StockAdjustment"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "StockAdjustment_businessId_number_key" ON "StockAdjustment"("businessId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "StockAdjustmentLine_businessId_id_key" ON "StockAdjustmentLine"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "StockTransfer_businessId_id_key" ON "StockTransfer"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "StockTransfer_businessId_number_key" ON "StockTransfer"("businessId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "StockTransferLine_businessId_id_key" ON "StockTransferLine"("businessId", "id");

-- CreateIndex
CREATE INDEX "Customer_businessId_name_idx" ON "Customer"("businessId", "name");

-- CreateIndex
CREATE INDEX "Customer_businessId_phone_idx" ON "Customer"("businessId", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_businessId_id_key" ON "Customer"("businessId", "id");

-- CreateIndex
CREATE INDEX "SalesDocument_businessId_type_status_idx" ON "SalesDocument"("businessId", "type", "status");

-- CreateIndex
CREATE INDEX "SalesDocument_businessId_customerId_idx" ON "SalesDocument"("businessId", "customerId");

-- CreateIndex
CREATE INDEX "SalesDocument_businessId_issueDate_idx" ON "SalesDocument"("businessId", "issueDate");

-- CreateIndex
CREATE UNIQUE INDEX "SalesDocument_businessId_id_key" ON "SalesDocument"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "SalesDocument_businessId_type_number_key" ON "SalesDocument"("businessId", "type", "number");

-- CreateIndex
CREATE UNIQUE INDEX "SalesDocumentLine_businessId_id_key" ON "SalesDocumentLine"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "SalesDocumentLine_businessId_documentId_lineNo_key" ON "SalesDocumentLine"("businessId", "documentId", "lineNo");

-- CreateIndex
CREATE INDEX "SalesAllocation_businessId_targetDocumentId_idx" ON "SalesAllocation"("businessId", "targetDocumentId");

-- CreateIndex
CREATE UNIQUE INDEX "SalesAllocation_businessId_id_key" ON "SalesAllocation"("businessId", "id");

-- CreateIndex
CREATE INDEX "CustomerPayment_businessId_customerId_receivedAt_idx" ON "CustomerPayment"("businessId", "customerId", "receivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerPayment_businessId_id_key" ON "CustomerPayment"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerPayment_businessId_number_key" ON "CustomerPayment"("businessId", "number");

-- CreateIndex
CREATE INDEX "TillSession_businessId_openedById_status_idx" ON "TillSession"("businessId", "openedById", "status");

-- CreateIndex
CREATE UNIQUE INDEX "TillSession_businessId_id_key" ON "TillSession"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "TillSession_businessId_number_key" ON "TillSession"("businessId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "TillCashEvent_businessId_id_key" ON "TillCashEvent"("businessId", "id");

-- CreateIndex
CREATE INDEX "Supplier_businessId_name_idx" ON "Supplier"("businessId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_businessId_id_key" ON "Supplier"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrder_businessId_id_key" ON "PurchaseOrder"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrder_businessId_number_key" ON "PurchaseOrder"("businessId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrderLine_businessId_id_key" ON "PurchaseOrderLine"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "GoodsReceipt_businessId_id_key" ON "GoodsReceipt"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "GoodsReceipt_businessId_number_key" ON "GoodsReceipt"("businessId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "GoodsReceiptLine_businessId_id_key" ON "GoodsReceiptLine"("businessId", "id");

-- CreateIndex
CREATE INDEX "SupplierBill_businessId_supplierId_status_idx" ON "SupplierBill"("businessId", "supplierId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierBill_businessId_id_key" ON "SupplierBill"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierBill_businessId_number_key" ON "SupplierBill"("businessId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierBillLine_businessId_id_key" ON "SupplierBillLine"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierPayment_businessId_id_key" ON "SupplierPayment"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierPayment_businessId_number_key" ON "SupplierPayment"("businessId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierPaymentAllocation_businessId_id_key" ON "SupplierPaymentAllocation"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ExpenseCategory_businessId_id_key" ON "ExpenseCategory"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ExpenseCategory_businessId_name_key" ON "ExpenseCategory"("businessId", "name");

-- CreateIndex
CREATE INDEX "Expense_businessId_expenseDate_idx" ON "Expense"("businessId", "expenseDate");

-- CreateIndex
CREATE UNIQUE INDEX "Expense_businessId_id_key" ON "Expense"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Expense_businessId_number_key" ON "Expense"("businessId", "number");

-- CreateIndex
CREATE INDEX "RecurringExpense_nextRunDate_active_idx" ON "RecurringExpense"("nextRunDate", "active");

-- CreateIndex
CREATE UNIQUE INDEX "RecurringExpense_businessId_id_key" ON "RecurringExpense"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "LedgerAccount_businessId_id_key" ON "LedgerAccount"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "LedgerAccount_businessId_code_key" ON "LedgerAccount"("businessId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "LedgerAccount_businessId_systemKey_key" ON "LedgerAccount"("businessId", "systemKey");

-- CreateIndex
CREATE UNIQUE INDEX "MoneyAccount_businessId_id_key" ON "MoneyAccount"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "MoneyAccount_businessId_ledgerAccountId_key" ON "MoneyAccount"("businessId", "ledgerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentMethod_businessId_id_key" ON "PaymentMethod"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentMethod_businessId_name_key" ON "PaymentMethod"("businessId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "MoneyTransfer_businessId_id_key" ON "MoneyTransfer"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "MoneyTransfer_businessId_number_key" ON "MoneyTransfer"("businessId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "EquityTransaction_businessId_id_key" ON "EquityTransaction"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "EquityTransaction_businessId_number_key" ON "EquityTransaction"("businessId", "number");

-- CreateIndex
CREATE INDEX "JournalEntry_businessId_entryDate_idx" ON "JournalEntry"("businessId", "entryDate");

-- CreateIndex
CREATE INDEX "JournalEntry_businessId_sourceType_sourceId_idx" ON "JournalEntry"("businessId", "sourceType", "sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "JournalEntry_businessId_id_key" ON "JournalEntry"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "JournalEntry_businessId_number_key" ON "JournalEntry"("businessId", "number");

-- CreateIndex
CREATE INDEX "JournalLine_businessId_accountId_idx" ON "JournalLine"("businessId", "accountId");

-- CreateIndex
CREATE INDEX "JournalLine_businessId_customerId_idx" ON "JournalLine"("businessId", "customerId");

-- CreateIndex
CREATE INDEX "JournalLine_businessId_supplierId_idx" ON "JournalLine"("businessId", "supplierId");

-- CreateIndex
CREATE UNIQUE INDEX "JournalLine_businessId_id_key" ON "JournalLine"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Reconciliation_businessId_id_key" ON "Reconciliation"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialYear_businessId_id_key" ON "FinancialYear"("businessId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialYear_businessId_startDate_key" ON "FinancialYear"("businessId", "startDate");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialYear_businessId_closingEntryId_key" ON "FinancialYear"("businessId", "closingEntryId");

-- CreateIndex
CREATE UNIQUE INDEX "SizeTier_code_key" ON "SizeTier"("code");

-- CreateIndex
CREATE UNIQUE INDEX "ModulePrice_moduleCode_tierId_effectiveFrom_key" ON "ModulePrice"("moduleCode", "tierId", "effectiveFrom");

-- CreateIndex
CREATE UNIQUE INDEX "Bundle_code_key" ON "Bundle"("code");

-- CreateIndex
CREATE UNIQUE INDEX "BundlePrice_bundleId_tierId_effectiveFrom_key" ON "BundlePrice"("bundleId", "tierId", "effectiveFrom");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_businessId_key" ON "Subscription"("businessId");

-- CreateIndex
CREATE INDEX "Subscription_status_currentPeriodEnd_idx" ON "Subscription"("status", "currentPeriodEnd");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionInvoice_number_key" ON "SubscriptionInvoice"("number");

-- CreateIndex
CREATE INDEX "SubscriptionPayment_status_createdAt_idx" ON "SubscriptionPayment"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionPayment_provider_providerReference_key" ON "SubscriptionPayment"("provider", "providerReference");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionReminder_subscriptionId_kind_periodEnd_key" ON "SubscriptionReminder"("subscriptionId", "kind", "periodEnd");

-- CreateIndex
CREATE UNIQUE INDEX "WebhookEvent_provider_eventId_key" ON "WebhookEvent"("provider", "eventId");

-- CreateIndex
CREATE INDEX "TenantAccessGrant_businessId_expiresAt_idx" ON "TenantAccessGrant"("businessId", "expiresAt");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessSettings" ADD CONSTRAINT "BusinessSettings_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MembershipLocation" ADD CONSTRAINT "MembershipLocation_businessId_membershipId_fkey" FOREIGN KEY ("businessId", "membershipId") REFERENCES "Membership"("businessId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MembershipLocation" ADD CONSTRAINT "MembershipLocation_businessId_locationId_fkey" FOREIGN KEY ("businessId", "locationId") REFERENCES "Location"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitation" ADD CONSTRAINT "Invitation_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitation" ADD CONSTRAINT "Invitation_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePolicy" ADD CONSTRAINT "RolePolicy_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentSequence" ADD CONSTRAINT "DocumentSequence_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IdempotencyKey" ADD CONSTRAINT "IdempotencyKey_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoredFile" ADD CONSTRAINT "StoredFile_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Approval" ADD CONSTRAINT "Approval_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Location" ADD CONSTRAINT "Location_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaxRate" ADD CONSTRAINT "TaxRate_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductCategory" ADD CONSTRAINT "ProductCategory_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_businessId_categoryId_fkey" FOREIGN KEY ("businessId", "categoryId") REFERENCES "ProductCategory"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_businessId_taxRateId_fkey" FOREIGN KEY ("businessId", "taxRateId") REFERENCES "TaxRate"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductUnit" ADD CONSTRAINT "ProductUnit_businessId_productId_fkey" FOREIGN KEY ("businessId", "productId") REFERENCES "Product"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Batch" ADD CONSTRAINT "Batch_businessId_productId_fkey" FOREIGN KEY ("businessId", "productId") REFERENCES "Product"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockLevel" ADD CONSTRAINT "StockLevel_businessId_productId_fkey" FOREIGN KEY ("businessId", "productId") REFERENCES "Product"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockLevel" ADD CONSTRAINT "StockLevel_businessId_locationId_fkey" FOREIGN KEY ("businessId", "locationId") REFERENCES "Location"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchStockLevel" ADD CONSTRAINT "BatchStockLevel_businessId_batchId_fkey" FOREIGN KEY ("businessId", "batchId") REFERENCES "Batch"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchStockLevel" ADD CONSTRAINT "BatchStockLevel_businessId_locationId_fkey" FOREIGN KEY ("businessId", "locationId") REFERENCES "Location"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_businessId_productId_fkey" FOREIGN KEY ("businessId", "productId") REFERENCES "Product"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_businessId_locationId_fkey" FOREIGN KEY ("businessId", "locationId") REFERENCES "Location"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_businessId_batchId_fkey" FOREIGN KEY ("businessId", "batchId") REFERENCES "Batch"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_businessId_salesDocumentLineId_fkey" FOREIGN KEY ("businessId", "salesDocumentLineId") REFERENCES "SalesDocumentLine"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_businessId_goodsReceiptLineId_fkey" FOREIGN KEY ("businessId", "goodsReceiptLineId") REFERENCES "GoodsReceiptLine"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_businessId_stockAdjustmentLineId_fkey" FOREIGN KEY ("businessId", "stockAdjustmentLineId") REFERENCES "StockAdjustmentLine"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_businessId_stockTransferLineId_fkey" FOREIGN KEY ("businessId", "stockTransferLineId") REFERENCES "StockTransferLine"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_businessId_reversesMovementId_fkey" FOREIGN KEY ("businessId", "reversesMovementId") REFERENCES "StockMovement"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAdjustment" ADD CONSTRAINT "StockAdjustment_businessId_locationId_fkey" FOREIGN KEY ("businessId", "locationId") REFERENCES "Location"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAdjustmentLine" ADD CONSTRAINT "StockAdjustmentLine_businessId_adjustmentId_fkey" FOREIGN KEY ("businessId", "adjustmentId") REFERENCES "StockAdjustment"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAdjustmentLine" ADD CONSTRAINT "StockAdjustmentLine_businessId_productId_fkey" FOREIGN KEY ("businessId", "productId") REFERENCES "Product"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockAdjustmentLine" ADD CONSTRAINT "StockAdjustmentLine_businessId_batchId_fkey" FOREIGN KEY ("businessId", "batchId") REFERENCES "Batch"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockTransfer" ADD CONSTRAINT "StockTransfer_businessId_fromLocationId_fkey" FOREIGN KEY ("businessId", "fromLocationId") REFERENCES "Location"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockTransfer" ADD CONSTRAINT "StockTransfer_businessId_toLocationId_fkey" FOREIGN KEY ("businessId", "toLocationId") REFERENCES "Location"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockTransferLine" ADD CONSTRAINT "StockTransferLine_businessId_transferId_fkey" FOREIGN KEY ("businessId", "transferId") REFERENCES "StockTransfer"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockTransferLine" ADD CONSTRAINT "StockTransferLine_businessId_productId_fkey" FOREIGN KEY ("businessId", "productId") REFERENCES "Product"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockTransferLine" ADD CONSTRAINT "StockTransferLine_businessId_batchId_fkey" FOREIGN KEY ("businessId", "batchId") REFERENCES "Batch"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesDocument" ADD CONSTRAINT "SalesDocument_businessId_customerId_fkey" FOREIGN KEY ("businessId", "customerId") REFERENCES "Customer"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesDocument" ADD CONSTRAINT "SalesDocument_businessId_locationId_fkey" FOREIGN KEY ("businessId", "locationId") REFERENCES "Location"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesDocument" ADD CONSTRAINT "SalesDocument_businessId_tillSessionId_fkey" FOREIGN KEY ("businessId", "tillSessionId") REFERENCES "TillSession"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesDocument" ADD CONSTRAINT "SalesDocument_businessId_convertedFromId_fkey" FOREIGN KEY ("businessId", "convertedFromId") REFERENCES "SalesDocument"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesDocument" ADD CONSTRAINT "SalesDocument_businessId_originalDocumentId_fkey" FOREIGN KEY ("businessId", "originalDocumentId") REFERENCES "SalesDocument"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesDocumentLine" ADD CONSTRAINT "SalesDocumentLine_businessId_documentId_fkey" FOREIGN KEY ("businessId", "documentId") REFERENCES "SalesDocument"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesDocumentLine" ADD CONSTRAINT "SalesDocumentLine_businessId_productId_fkey" FOREIGN KEY ("businessId", "productId") REFERENCES "Product"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesDocumentLine" ADD CONSTRAINT "SalesDocumentLine_businessId_unitId_fkey" FOREIGN KEY ("businessId", "unitId") REFERENCES "ProductUnit"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesDocumentLine" ADD CONSTRAINT "SalesDocumentLine_businessId_originalLineId_fkey" FOREIGN KEY ("businessId", "originalLineId") REFERENCES "SalesDocumentLine"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesAllocation" ADD CONSTRAINT "SalesAllocation_businessId_targetDocumentId_fkey" FOREIGN KEY ("businessId", "targetDocumentId") REFERENCES "SalesDocument"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesAllocation" ADD CONSTRAINT "SalesAllocation_businessId_creditNoteId_fkey" FOREIGN KEY ("businessId", "creditNoteId") REFERENCES "SalesDocument"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesAllocation" ADD CONSTRAINT "SalesAllocation_businessId_paymentId_fkey" FOREIGN KEY ("businessId", "paymentId") REFERENCES "CustomerPayment"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerPayment" ADD CONSTRAINT "CustomerPayment_businessId_customerId_fkey" FOREIGN KEY ("businessId", "customerId") REFERENCES "Customer"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerPayment" ADD CONSTRAINT "CustomerPayment_businessId_paymentMethodId_fkey" FOREIGN KEY ("businessId", "paymentMethodId") REFERENCES "PaymentMethod"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerPayment" ADD CONSTRAINT "CustomerPayment_businessId_moneyAccountId_fkey" FOREIGN KEY ("businessId", "moneyAccountId") REFERENCES "MoneyAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerPayment" ADD CONSTRAINT "CustomerPayment_businessId_tillSessionId_fkey" FOREIGN KEY ("businessId", "tillSessionId") REFERENCES "TillSession"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TillSession" ADD CONSTRAINT "TillSession_businessId_locationId_fkey" FOREIGN KEY ("businessId", "locationId") REFERENCES "Location"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TillSession" ADD CONSTRAINT "TillSession_businessId_cashMoneyAccountId_fkey" FOREIGN KEY ("businessId", "cashMoneyAccountId") REFERENCES "MoneyAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TillCashEvent" ADD CONSTRAINT "TillCashEvent_businessId_sessionId_fkey" FOREIGN KEY ("businessId", "sessionId") REFERENCES "TillSession"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TillCashEvent" ADD CONSTRAINT "TillCashEvent_businessId_toMoneyAccountId_fkey" FOREIGN KEY ("businessId", "toMoneyAccountId") REFERENCES "MoneyAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Supplier" ADD CONSTRAINT "Supplier_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_businessId_supplierId_fkey" FOREIGN KEY ("businessId", "supplierId") REFERENCES "Supplier"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_businessId_locationId_fkey" FOREIGN KEY ("businessId", "locationId") REFERENCES "Location"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrderLine" ADD CONSTRAINT "PurchaseOrderLine_businessId_purchaseOrderId_fkey" FOREIGN KEY ("businessId", "purchaseOrderId") REFERENCES "PurchaseOrder"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrderLine" ADD CONSTRAINT "PurchaseOrderLine_businessId_productId_fkey" FOREIGN KEY ("businessId", "productId") REFERENCES "Product"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrderLine" ADD CONSTRAINT "PurchaseOrderLine_businessId_unitId_fkey" FOREIGN KEY ("businessId", "unitId") REFERENCES "ProductUnit"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceipt" ADD CONSTRAINT "GoodsReceipt_businessId_supplierId_fkey" FOREIGN KEY ("businessId", "supplierId") REFERENCES "Supplier"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceipt" ADD CONSTRAINT "GoodsReceipt_businessId_locationId_fkey" FOREIGN KEY ("businessId", "locationId") REFERENCES "Location"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceipt" ADD CONSTRAINT "GoodsReceipt_businessId_purchaseOrderId_fkey" FOREIGN KEY ("businessId", "purchaseOrderId") REFERENCES "PurchaseOrder"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptLine" ADD CONSTRAINT "GoodsReceiptLine_businessId_goodsReceiptId_fkey" FOREIGN KEY ("businessId", "goodsReceiptId") REFERENCES "GoodsReceipt"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptLine" ADD CONSTRAINT "GoodsReceiptLine_businessId_productId_fkey" FOREIGN KEY ("businessId", "productId") REFERENCES "Product"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptLine" ADD CONSTRAINT "GoodsReceiptLine_businessId_unitId_fkey" FOREIGN KEY ("businessId", "unitId") REFERENCES "ProductUnit"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptLine" ADD CONSTRAINT "GoodsReceiptLine_businessId_purchaseOrderLineId_fkey" FOREIGN KEY ("businessId", "purchaseOrderLineId") REFERENCES "PurchaseOrderLine"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptLine" ADD CONSTRAINT "GoodsReceiptLine_businessId_batchId_fkey" FOREIGN KEY ("businessId", "batchId") REFERENCES "Batch"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierBill" ADD CONSTRAINT "SupplierBill_businessId_supplierId_fkey" FOREIGN KEY ("businessId", "supplierId") REFERENCES "Supplier"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierBill" ADD CONSTRAINT "SupplierBill_businessId_goodsReceiptId_fkey" FOREIGN KEY ("businessId", "goodsReceiptId") REFERENCES "GoodsReceipt"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierBillLine" ADD CONSTRAINT "SupplierBillLine_businessId_billId_fkey" FOREIGN KEY ("businessId", "billId") REFERENCES "SupplierBill"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierBillLine" ADD CONSTRAINT "SupplierBillLine_businessId_productId_fkey" FOREIGN KEY ("businessId", "productId") REFERENCES "Product"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierBillLine" ADD CONSTRAINT "SupplierBillLine_businessId_unitId_fkey" FOREIGN KEY ("businessId", "unitId") REFERENCES "ProductUnit"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierBillLine" ADD CONSTRAINT "SupplierBillLine_businessId_goodsReceiptLineId_fkey" FOREIGN KEY ("businessId", "goodsReceiptLineId") REFERENCES "GoodsReceiptLine"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierBillLine" ADD CONSTRAINT "SupplierBillLine_businessId_accountId_fkey" FOREIGN KEY ("businessId", "accountId") REFERENCES "LedgerAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierPayment" ADD CONSTRAINT "SupplierPayment_businessId_supplierId_fkey" FOREIGN KEY ("businessId", "supplierId") REFERENCES "Supplier"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierPayment" ADD CONSTRAINT "SupplierPayment_businessId_paymentMethodId_fkey" FOREIGN KEY ("businessId", "paymentMethodId") REFERENCES "PaymentMethod"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierPayment" ADD CONSTRAINT "SupplierPayment_businessId_moneyAccountId_fkey" FOREIGN KEY ("businessId", "moneyAccountId") REFERENCES "MoneyAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierPaymentAllocation" ADD CONSTRAINT "SupplierPaymentAllocation_businessId_paymentId_fkey" FOREIGN KEY ("businessId", "paymentId") REFERENCES "SupplierPayment"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierPaymentAllocation" ADD CONSTRAINT "SupplierPaymentAllocation_businessId_billId_fkey" FOREIGN KEY ("businessId", "billId") REFERENCES "SupplierBill"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpenseCategory" ADD CONSTRAINT "ExpenseCategory_businessId_accountId_fkey" FOREIGN KEY ("businessId", "accountId") REFERENCES "LedgerAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_businessId_categoryId_fkey" FOREIGN KEY ("businessId", "categoryId") REFERENCES "ExpenseCategory"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_businessId_moneyAccountId_fkey" FOREIGN KEY ("businessId", "moneyAccountId") REFERENCES "MoneyAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_businessId_tillSessionId_fkey" FOREIGN KEY ("businessId", "tillSessionId") REFERENCES "TillSession"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_businessId_recurringExpenseId_fkey" FOREIGN KEY ("businessId", "recurringExpenseId") REFERENCES "RecurringExpense"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_businessId_receiptFileId_fkey" FOREIGN KEY ("businessId", "receiptFileId") REFERENCES "StoredFile"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecurringExpense" ADD CONSTRAINT "RecurringExpense_businessId_categoryId_fkey" FOREIGN KEY ("businessId", "categoryId") REFERENCES "ExpenseCategory"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecurringExpense" ADD CONSTRAINT "RecurringExpense_businessId_moneyAccountId_fkey" FOREIGN KEY ("businessId", "moneyAccountId") REFERENCES "MoneyAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerAccount" ADD CONSTRAINT "LedgerAccount_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MoneyAccount" ADD CONSTRAINT "MoneyAccount_businessId_ledgerAccountId_fkey" FOREIGN KEY ("businessId", "ledgerAccountId") REFERENCES "LedgerAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MoneyAccount" ADD CONSTRAINT "MoneyAccount_businessId_locationId_fkey" FOREIGN KEY ("businessId", "locationId") REFERENCES "Location"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentMethod" ADD CONSTRAINT "PaymentMethod_businessId_moneyAccountId_fkey" FOREIGN KEY ("businessId", "moneyAccountId") REFERENCES "MoneyAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MoneyTransfer" ADD CONSTRAINT "MoneyTransfer_businessId_fromAccountId_fkey" FOREIGN KEY ("businessId", "fromAccountId") REFERENCES "MoneyAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MoneyTransfer" ADD CONSTRAINT "MoneyTransfer_businessId_toAccountId_fkey" FOREIGN KEY ("businessId", "toAccountId") REFERENCES "MoneyAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EquityTransaction" ADD CONSTRAINT "EquityTransaction_businessId_moneyAccountId_fkey" FOREIGN KEY ("businessId", "moneyAccountId") REFERENCES "MoneyAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_businessId_reversesEntryId_fkey" FOREIGN KEY ("businessId", "reversesEntryId") REFERENCES "JournalEntry"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_businessId_entryId_fkey" FOREIGN KEY ("businessId", "entryId") REFERENCES "JournalEntry"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_businessId_accountId_fkey" FOREIGN KEY ("businessId", "accountId") REFERENCES "LedgerAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_businessId_customerId_fkey" FOREIGN KEY ("businessId", "customerId") REFERENCES "Customer"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_businessId_supplierId_fkey" FOREIGN KEY ("businessId", "supplierId") REFERENCES "Supplier"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_businessId_locationId_fkey" FOREIGN KEY ("businessId", "locationId") REFERENCES "Location"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_businessId_reconciliationId_fkey" FOREIGN KEY ("businessId", "reconciliationId") REFERENCES "Reconciliation"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reconciliation" ADD CONSTRAINT "Reconciliation_businessId_moneyAccountId_fkey" FOREIGN KEY ("businessId", "moneyAccountId") REFERENCES "MoneyAccount"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialYear" ADD CONSTRAINT "FinancialYear_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialYear" ADD CONSTRAINT "FinancialYear_businessId_closingEntryId_fkey" FOREIGN KEY ("businessId", "closingEntryId") REFERENCES "JournalEntry"("businessId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModulePrice" ADD CONSTRAINT "ModulePrice_moduleCode_fkey" FOREIGN KEY ("moduleCode") REFERENCES "PlatformModule"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModulePrice" ADD CONSTRAINT "ModulePrice_tierId_fkey" FOREIGN KEY ("tierId") REFERENCES "SizeTier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BundleModule" ADD CONSTRAINT "BundleModule_bundleId_fkey" FOREIGN KEY ("bundleId") REFERENCES "Bundle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BundleModule" ADD CONSTRAINT "BundleModule_moduleCode_fkey" FOREIGN KEY ("moduleCode") REFERENCES "PlatformModule"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BundlePrice" ADD CONSTRAINT "BundlePrice_bundleId_fkey" FOREIGN KEY ("bundleId") REFERENCES "Bundle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BundlePrice" ADD CONSTRAINT "BundlePrice_tierId_fkey" FOREIGN KEY ("tierId") REFERENCES "SizeTier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_tierId_fkey" FOREIGN KEY ("tierId") REFERENCES "SizeTier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_bundleId_fkey" FOREIGN KEY ("bundleId") REFERENCES "Bundle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_termMonths_fkey" FOREIGN KEY ("termMonths") REFERENCES "BillingTerm"("months") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionModule" ADD CONSTRAINT "SubscriptionModule_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionModule" ADD CONSTRAINT "SubscriptionModule_moduleCode_fkey" FOREIGN KEY ("moduleCode") REFERENCES "PlatformModule"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionInvoice" ADD CONSTRAINT "SubscriptionInvoice_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionInvoiceLine" ADD CONSTRAINT "SubscriptionInvoiceLine_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "SubscriptionInvoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionPayment" ADD CONSTRAINT "SubscriptionPayment_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionPayment" ADD CONSTRAINT "SubscriptionPayment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "SubscriptionInvoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionReminder" ADD CONSTRAINT "SubscriptionReminder_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlatformAdmin" ADD CONSTRAINT "PlatformAdmin_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TenantAccessGrant" ADD CONSTRAINT "TenantAccessGrant_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "PlatformAdmin"("userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TenantAccessGrant" ADD CONSTRAINT "TenantAccessGrant_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

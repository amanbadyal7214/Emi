import {
  pgTable, text, varchar, integer, boolean, timestamp, date, numeric, jsonb, serial, uuid, pgEnum, uniqueIndex, index
} from "drizzle-orm/pg-core";

// ─── ENUMS ───
export const userRoleEnum = pgEnum("user_role", ["super_admin", "admin", "manager", "collection_agent", "accountant"]);
export const customerStatusEnum = pgEnum("customer_status", ["active", "paid", "overdue", "closed", "disputed", "blocked", "do_not_contact"]);
export const kycStatusEnum = pgEnum("kyc_status", ["pending", "verified", "rejected"]);
export const deviceStatusEnum = pgEnum("device_status", ["active", "returned", "replaced", "closed", "lost", "disputed"]);
export const contractStatusEnum = pgEnum("contract_status", ["draft", "active", "completed", "overdue", "defaulted", "cancelled", "restructured"]);
export const emiStatusEnum = pgEnum("emi_status", ["upcoming", "due_today", "due_tomorrow", "paid", "partially_paid", "overdue", "waived", "cancelled"]);
export const paymentStatusEnum = pgEnum("payment_status", ["created", "pending", "paid", "failed", "expired", "refunded"]);
export const callStatusEnum = pgEnum("call_status", ["scheduled", "calling", "connected", "no_answer", "busy", "failed", "completed", "cancelled"]);
export const callOutcomeEnum = pgEnum("call_outcome", ["payment_received", "promise_to_pay", "callback_requested", "customer_dispute", "customer_unavailable", "wrong_number", "no_answer", "busy", "payment_link_requested", "financial_difficulty", "other"]);
export const ptpStatusEnum = pgEnum("ptp_status", ["active", "fulfilled", "broken", "cancelled"]);
export const commStatusEnum = pgEnum("comm_status", ["queued", "sent", "delivered", "failed", "cancelled", "blocked", "opted_out"]);
export const priorityEnum = pgEnum("priority_level", ["low", "medium", "high", "critical"]);
export const interestTypeEnum = pgEnum("interest_type", ["flat", "reducing", "zero", "custom"]);
export const taskStatusEnum = pgEnum("task_status", ["pending", "in_progress", "completed", "cancelled", "escalated"]);

// ─── USERS ───
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  role: userRoleEnum("role").notNull().default("collection_agent"),
  phone: varchar("phone", { length: 20 }),
  isActive: boolean("is_active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── SESSIONS ───
export const sessions = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── CUSTOMERS ───
export const customers = pgTable("customers", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: varchar("customer_id", { length: 20 }).notNull().unique(),
  fullName: varchar("full_name", { length: 200 }).notNull(),
  guardianName: varchar("guardian_name", { length: 200 }),
  mobile: varchar("mobile", { length: 15 }).notNull(),
  alternateMobile: varchar("alternate_mobile", { length: 15 }),
  email: varchar("email", { length: 255 }),
  dateOfBirth: date("date_of_birth"),
  address: text("address"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 100 }),
  pincode: varchar("pincode", { length: 10 }),
  customerType: varchar("customer_type", { length: 50 }).default("individual"),
  kycStatus: kycStatusEnum("kyc_status").default("pending"),
  kycReference: varchar("kyc_reference", { length: 100 }),
  status: customerStatusEnum("status").notNull().default("active"),
  notes: text("notes"),
  smsAllowed: boolean("sms_allowed").notNull().default(true),
  whatsappAllowed: boolean("whatsapp_allowed").notNull().default(true),
  callsAllowed: boolean("calls_allowed").notNull().default(true),
  emailAllowed: boolean("email_allowed").notNull().default(true),
  dndEnabled: boolean("dnd_enabled").notNull().default(false),
  dndReason: text("dnd_reason"),
  dndDate: timestamp("dnd_date"),
  assignedAgentId: uuid("assigned_agent_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  deletedAt: timestamp("deleted_at"),
}, (table) => [
  index("idx_customers_status").on(table.status),
  index("idx_customers_mobile").on(table.mobile),
  index("idx_customers_agent").on(table.assignedAgentId),
]);

// ─── DEVICES ───
export const devices = pgTable("devices", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id").notNull().references(() => customers.id),
  brand: varchar("brand", { length: 100 }).notNull(),
  model: varchar("model", { length: 100 }).notNull(),
  variant: varchar("variant", { length: 100 }),
  color: varchar("color", { length: 50 }),
  imei1: varchar("imei1", { length: 20 }),
  imei2: varchar("imei2", { length: 20 }),
  serialNumber: varchar("serial_number", { length: 100 }),
  invoiceNumber: varchar("invoice_number", { length: 100 }),
  purchasePrice: numeric("purchase_price", { precision: 12, scale: 2 }).notNull(),
  sellingPrice: numeric("selling_price", { precision: 12, scale: 2 }).notNull(),
  purchaseDate: date("purchase_date"),
  storeLocation: varchar("store_location", { length: 200 }),
  warranty: varchar("warranty", { length: 100 }),
  status: deviceStatusEnum("status").notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── EMI CONTRACTS ───
export const emiContracts = pgTable("emi_contracts", {
  id: uuid("id").defaultRandom().primaryKey(),
  contractId: varchar("contract_id", { length: 20 }).notNull().unique(),
  customerId: uuid("customer_id").notNull().references(() => customers.id),
  deviceId: uuid("device_id").references(() => devices.id),
  principalAmount: numeric("principal_amount", { precision: 12, scale: 2 }).notNull(),
  downPayment: numeric("down_payment", { precision: 12, scale: 2 }).notNull().default("0"),
  financedAmount: numeric("financed_amount", { precision: 12, scale: 2 }).notNull(),
  interestType: interestTypeEnum("interest_type").notNull().default("flat"),
  interestRate: numeric("interest_rate", { precision: 5, scale: 2 }).notNull().default("0"),
  processingFee: numeric("processing_fee", { precision: 12, scale: 2 }).notNull().default("0"),
  totalPayable: numeric("total_payable", { precision: 12, scale: 2 }).notNull(),
  emiAmount: numeric("emi_amount", { precision: 12, scale: 2 }).notNull(),
  numberOfInstallments: integer("number_of_installments").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  dueDay: integer("due_day").notNull().default(1),
  paymentMethod: varchar("payment_method", { length: 50 }),
  status: contractStatusEnum("status").notNull().default("draft"),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_contracts_customer").on(table.customerId),
  index("idx_contracts_status").on(table.status),
]);

// ─── EMI INSTALLMENTS ───
export const emiInstallments = pgTable("emi_installments", {
  id: uuid("id").defaultRandom().primaryKey(),
  contractId: uuid("contract_id").notNull().references(() => emiContracts.id),
  installmentNumber: integer("installment_number").notNull(),
  dueDate: date("due_date").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  principalComponent: numeric("principal_component", { precision: 12, scale: 2 }),
  interestComponent: numeric("interest_component", { precision: 12, scale: 2 }),
  paidAmount: numeric("paid_amount", { precision: 12, scale: 2 }).notNull().default("0"),
  remainingAmount: numeric("remaining_amount", { precision: 12, scale: 2 }).notNull(),
  status: emiStatusEnum("status").notNull().default("upcoming"),
  paidDate: date("paid_date"),
  lateFee: numeric("late_fee", { precision: 12, scale: 2 }).default("0"),
  paymentReference: varchar("payment_reference", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_installments_contract").on(table.contractId),
  index("idx_installments_due_date").on(table.dueDate),
  index("idx_installments_status").on(table.status),
]);

// ─── PAYMENTS ───
export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  transactionId: varchar("transaction_id", { length: 50 }).notNull().unique(),
  customerId: uuid("customer_id").notNull().references(() => customers.id),
  contractId: uuid("contract_id").references(() => emiContracts.id),
  installmentId: uuid("installment_id").references(() => emiInstallments.id),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  paymentMethod: varchar("payment_method", { length: 50 }),
  gateway: varchar("gateway", { length: 50 }),
  gatewayTransactionId: varchar("gateway_transaction_id", { length: 100 }),
  status: paymentStatusEnum("status").notNull().default("pending"),
  reference: varchar("reference", { length: 200 }),
  type: varchar("type", { length: 30 }).notNull().default("payment"),
  createdBy: uuid("created_by").references(() => users.id),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_payments_customer").on(table.customerId),
  index("idx_payments_status").on(table.status),
]);

// ─── PAYMENT LINKS ───
export const paymentLinks = pgTable("payment_links", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id").notNull().references(() => customers.id),
  contractId: uuid("contract_id").references(() => emiContracts.id),
  installmentId: uuid("installment_id").references(() => emiInstallments.id),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  linkUrl: text("link_url"),
  shortCode: varchar("short_code", { length: 20 }).unique(),
  status: paymentStatusEnum("status").notNull().default("created"),
  expiresAt: timestamp("expires_at"),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── CALL LOGS ───
export const callLogs = pgTable("call_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id").notNull().references(() => customers.id),
  agentId: uuid("agent_id").references(() => users.id),
  contractId: uuid("contract_id").references(() => emiContracts.id),
  callType: varchar("call_type", { length: 50 }).notNull(),
  phoneNumber: varchar("phone_number", { length: 15 }).notNull(),
  status: callStatusEnum("status").notNull().default("scheduled"),
  outcome: callOutcomeEnum("outcome"),
  duration: integer("duration"),
  startTime: timestamp("start_time"),
  endTime: timestamp("end_time"),
  scheduledAt: timestamp("scheduled_at"),
  priority: priorityEnum("priority").default("medium"),
  notes: text("notes"),
  providerCallId: varchar("provider_call_id", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_calls_customer").on(table.customerId),
  index("idx_calls_agent").on(table.agentId),
  index("idx_calls_status").on(table.status),
]);

// ─── CALL RECORDINGS ───
export const callRecordings = pgTable("call_recordings", {
  id: uuid("id").defaultRandom().primaryKey(),
  callId: uuid("call_id").notNull().references(() => callLogs.id),
  storageKey: text("storage_key"),
  duration: integer("duration"),
  fileSize: integer("file_size"),
  mimeType: varchar("mime_type", { length: 50 }),
  disclosureGiven: boolean("disclosure_given").default(false),
  retentionDate: date("retention_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── CALL AI ANALYSIS ───
export const callAiAnalysis = pgTable("call_ai_analysis", {
  id: uuid("id").defaultRandom().primaryKey(),
  callId: uuid("call_id").notNull().references(() => callLogs.id),
  transcript: text("transcript"),
  summary: text("summary"),
  customerIntent: varchar("customer_intent", { length: 100 }),
  paymentPromiseDetected: boolean("payment_promise_detected").default(false),
  promisedAmount: numeric("promised_amount", { precision: 12, scale: 2 }),
  promisedDate: date("promised_date"),
  disputeDetected: boolean("dispute_detected").default(false),
  followUpRecommendation: text("follow_up_recommendation"),
  sentiment: varchar("sentiment", { length: 50 }),
  processingStatus: varchar("processing_status", { length: 30 }).default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── PROMISE TO PAY ───
export const promiseToPay = pgTable("promise_to_pay", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id").notNull().references(() => customers.id),
  contractId: uuid("contract_id").references(() => emiContracts.id),
  installmentId: uuid("installment_id").references(() => emiInstallments.id),
  callId: uuid("call_id").references(() => callLogs.id),
  agentId: uuid("agent_id").references(() => users.id),
  promisedAmount: numeric("promised_amount", { precision: 12, scale: 2 }).notNull(),
  promiseDate: date("promise_date").notNull(),
  status: ptpStatusEnum("status").notNull().default("active"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_ptp_customer").on(table.customerId),
  index("idx_ptp_status").on(table.status),
]);

// ─── COLLECTION TASKS ───
export const collectionTasks = pgTable("collection_tasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id").notNull().references(() => customers.id),
  contractId: uuid("contract_id").references(() => emiContracts.id),
  agentId: uuid("agent_id").references(() => users.id),
  taskType: varchar("task_type", { length: 50 }).notNull(),
  priority: priorityEnum("priority").default("medium"),
  status: taskStatusEnum("status").notNull().default("pending"),
  dueDate: date("due_date"),
  notes: text("notes"),
  outcome: text("outcome"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_tasks_agent").on(table.agentId),
  index("idx_tasks_status").on(table.status),
]);

// ─── MESSAGE TEMPLATES ───
export const messageTemplates = pgTable("message_templates", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  channel: varchar("channel", { length: 30 }).notNull(),
  language: varchar("language", { length: 20 }).notNull().default("en"),
  content: text("content").notNull(),
  variables: jsonb("variables"),
  isActive: boolean("is_active").notNull().default(true),
  approvalStatus: varchar("approval_status", { length: 20 }).default("pending"),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── MESSAGE LOGS ───
export const messageLogs = pgTable("message_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id").notNull().references(() => customers.id),
  channel: varchar("channel", { length: 30 }).notNull(),
  templateId: uuid("template_id").references(() => messageTemplates.id),
  content: text("content").notNull(),
  status: commStatusEnum("status").notNull().default("queued"),
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  failureReason: text("failure_reason"),
  providerMessageId: varchar("provider_message_id", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── AUTOMATION RULES ───
export const automationRules = pgTable("automation_rules", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  description: text("description"),
  triggerType: varchar("trigger_type", { length: 50 }).notNull(),
  triggerDays: integer("trigger_days").notNull(),
  conditions: jsonb("conditions"),
  actions: jsonb("actions"),
  channel: varchar("channel", { length: 30 }),
  templateId: uuid("template_id").references(() => messageTemplates.id),
  isActive: boolean("is_active").notNull().default(true),
  maxRetries: integer("max_retries").default(3),
  priority: integer("priority").default(0),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── AUTOMATION RUNS ───
export const automationRuns = pgTable("automation_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  ruleId: uuid("rule_id").notNull().references(() => automationRules.id),
  customerId: uuid("customer_id").references(() => customers.id),
  installmentId: uuid("installment_id").references(() => emiInstallments.id),
  status: varchar("status", { length: 30 }).notNull().default("pending"),
  result: jsonb("result"),
  error: text("error"),
  executedAt: timestamp("executed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── NOTIFICATIONS ───
export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id),
  title: varchar("title", { length: 200 }).notNull(),
  message: text("message").notNull(),
  type: varchar("type", { length: 50 }).notNull(),
  entityType: varchar("entity_type", { length: 50 }),
  entityId: uuid("entity_id"),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── AUDIT LOGS ───
export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id),
  userRole: varchar("user_role", { length: 30 }),
  action: varchar("action", { length: 100 }).notNull(),
  entity: varchar("entity", { length: 50 }).notNull(),
  entityId: varchar("entity_id", { length: 100 }),
  oldValue: jsonb("old_value"),
  newValue: jsonb("new_value"),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_audit_entity").on(table.entity, table.entityId),
  index("idx_audit_user").on(table.userId),
]);

// ─── COMPLIANCE SETTINGS ───
export const complianceSettings = pgTable("compliance_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  settingKey: varchar("setting_key", { length: 100 }).notNull().unique(),
  settingValue: jsonb("setting_value").notNull(),
  description: text("description"),
  updatedBy: uuid("updated_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── SYSTEM SETTINGS ───
export const systemSettings = pgTable("system_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  category: varchar("category", { length: 50 }).notNull(),
  settingKey: varchar("setting_key", { length: 100 }).notNull().unique(),
  settingValue: jsonb("setting_value").notNull(),
  description: text("description"),
  updatedBy: uuid("updated_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── INTEGRATION CONFIGS ───
export const integrationConfigs = pgTable("integration_configs", {
  id: uuid("id").defaultRandom().primaryKey(),
  provider: varchar("provider", { length: 50 }).notNull(),
  providerType: varchar("provider_type", { length: 30 }).notNull(),
  config: jsonb("config").notNull(),
  isActive: boolean("is_active").notNull().default(false),
  environment: varchar("environment", { length: 20 }).default("sandbox"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── WEBHOOK EVENTS ───
export const webhookEvents = pgTable("webhook_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  provider: varchar("provider", { length: 50 }).notNull(),
  eventType: varchar("event_type", { length: 50 }).notNull(),
  eventId: varchar("event_id", { length: 100 }),
  payload: jsonb("payload"),
  signature: text("signature"),
  processingStatus: varchar("processing_status", { length: 30 }).notNull().default("pending"),
  error: text("error"),
  processedAt: timestamp("processed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("idx_webhook_idempotency").on(table.provider, table.eventId),
]);

// ─── CUSTOMER DOCUMENTS ───
export const customerDocuments = pgTable("customer_documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id").notNull().references(() => customers.id),
  documentType: varchar("document_type", { length: 50 }).notNull(),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  storageKey: text("storage_key"),
  fileSize: integer("file_size"),
  mimeType: varchar("mime_type", { length: 100 }),
  uploadedBy: uuid("uploaded_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── LOGIN LOGS ───
export const loginLogs = pgTable("login_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id),
  email: varchar("email", { length: 255 }).notNull(),
  success: boolean("success").notNull(),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  failureReason: varchar("failure_reason", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

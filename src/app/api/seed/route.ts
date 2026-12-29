import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, customers, devices, emiContracts, emiInstallments, payments, callLogs, promiseToPay, collectionTasks, automationRules, complianceSettings, auditLogs, messageTemplates } from "@/db/schema";
import { hashPassword } from "@/lib/auth";
import { generateId } from "@/lib/utils";
import { count } from "drizzle-orm";

export async function POST() {
  try {
    // Check if already seeded
    const [existing] = await db.select({ count: count() }).from(users);
    if (existing.count > 0) {
      return NextResponse.json({ message: "Database already seeded" });
    }

    const password = await hashPassword("password123");

    // Create users
    const [admin] = await db.insert(users).values({
      email: "admin@example.com",
      passwordHash: password,
      firstName: "Super",
      lastName: "Admin",
      role: "super_admin",
      phone: "9876543210",
    }).returning();

    const [manager] = await db.insert(users).values({
      email: "manager@example.com",
      passwordHash: password,
      firstName: "Rajesh",
      lastName: "Kumar",
      role: "manager",
      phone: "9876543211",
    }).returning();

    const [accountant] = await db.insert(users).values({
      email: "accountant@example.com",
      passwordHash: password,
      firstName: "Priya",
      lastName: "Sharma",
      role: "accountant",
      phone: "9876543212",
    }).returning();

    // Create 10 agents
    const agentNames = [
      ["Amit", "Verma"], ["Rahul", "Singh"], ["Sneha", "Patel"],
      ["Vikram", "Mehta"], ["Anjali", "Gupta"], ["Kiran", "Reddy"],
      ["Suresh", "Nair"], ["Pooja", "Joshi"], ["Manoj", "Tiwari"],
      ["Deepa", "Rao"],
    ];
    const agents = [];
    for (let i = 0; i < agentNames.length; i++) {
      const [agent] = await db.insert(users).values({
        email: i === 0 ? "agent@example.com" : `agent${i + 1}@example.com`,
        passwordHash: password,
        firstName: agentNames[i][0],
        lastName: agentNames[i][1],
        role: "collection_agent",
        phone: `98765${(43213 + i).toString()}`,
      }).returning();
      agents.push(agent);
    }

    // Create 50 customers
    const firstNames = ["Arun", "Sita", "Mohan", "Lakshmi", "Ravi", "Meena", "Sunil", "Kavita", "Anil", "Nisha",
      "Ramesh", "Geeta", "Prakash", "Sunita", "Vijay", "Rekha", "Dinesh", "Asha", "Naresh", "Jaya",
      "Ganesh", "Padma", "Mukesh", "Radha", "Sanjay", "Uma", "Rajendra", "Parvati", "Mahesh", "Savita",
      "Dilip", "Kamla", "Ashok", "Saroj", "Vinod", "Manju", "Pankaj", "Seema", "Harish", "Lata",
      "Yogesh", "Kanta", "Rakesh", "Shanti", "Girish", "Usha", "Pramod", "Indu", "Santosh", "Neelam"];
    const lastNames = ["Sharma", "Verma", "Gupta", "Singh", "Kumar", "Patel", "Joshi", "Mehta", "Reddy", "Nair"];
    const cities = ["Mumbai", "Delhi", "Bangalore", "Hyderabad", "Chennai", "Pune", "Kolkata", "Ahmedabad", "Jaipur", "Lucknow"];
    const states = ["Maharashtra", "Delhi", "Karnataka", "Telangana", "Tamil Nadu", "Maharashtra", "West Bengal", "Gujarat", "Rajasthan", "Uttar Pradesh"];

    const customerRecords = [];
    for (let i = 0; i < 50; i++) {
      const cityIdx = i % 10;
      const [cust] = await db.insert(customers).values({
        customerId: generateId("CUS"),
        fullName: `${firstNames[i]} ${lastNames[i % 10]}`,
        guardianName: `${firstNames[(i + 20) % 50]} ${lastNames[i % 10]}`,
        mobile: `9${(100000000 + i * 11111111).toString().slice(0, 9)}`,
        alternateMobile: i % 3 === 0 ? `8${(100000000 + i * 22222222).toString().slice(0, 9)}` : null,
        email: `${firstNames[i].toLowerCase()}${i}@email.com`,
        dateOfBirth: `${1985 + (i % 15)}-${String((i % 12) + 1).padStart(2, "0")}-${String((i % 28) + 1).padStart(2, "0")}`,
        address: `${100 + i}, ${["MG Road", "Station Road", "Gandhi Nagar", "Nehru Street", "Park Avenue"][i % 5]}`,
        city: cities[cityIdx],
        state: states[cityIdx],
        pincode: `${400000 + i * 100}`,
        customerType: "individual",
        kycStatus: i % 5 === 0 ? "pending" : "verified",
        status: i < 30 ? "active" : i < 40 ? "paid" : i < 45 ? "overdue" : "closed",
        assignedAgentId: agents[i % agents.length].id,
        dndEnabled: i === 47,
        dndReason: i === 47 ? "Customer requested" : null,
      }).returning();
      customerRecords.push(cust);
    }

    // Create devices and contracts
    const brands = ["Samsung", "Apple", "OnePlus", "Xiaomi", "Realme", "Vivo", "Oppo", "Nothing", "Google", "Motorola"];
    const models = ["Galaxy S24", "iPhone 15", "12R", "14 Pro", "GT Neo 5", "V30", "Reno 11", "Phone 2", "Pixel 8", "Edge 50"];
    const prices = [45000, 79000, 35000, 28000, 22000, 32000, 29000, 42000, 55000, 25000];

    const contractRecords = [];
    for (let i = 0; i < 50; i++) {
      const brandIdx = i % 10;
      const price = prices[brandIdx];

      const [device] = await db.insert(devices).values({
        customerId: customerRecords[i].id,
        brand: brands[brandIdx],
        model: models[brandIdx],
        variant: ["128GB", "256GB", "512GB"][i % 3],
        color: ["Black", "White", "Blue", "Green", "Silver"][i % 5],
        imei1: `35${(1000000000000 + i * 11111111111).toString().slice(0, 13)}`,
        imei2: `35${(2000000000000 + i * 11111111111).toString().slice(0, 13)}`,
        purchasePrice: (price * 0.8).toFixed(2),
        sellingPrice: price.toFixed(2),
        purchaseDate: "2024-06-15",
        storeLocation: cities[i % 10],
        warranty: "1 Year",
        status: "active",
      }).returning();

      const downPayment = Math.round(price * 0.2);
      const financed = price - downPayment;
      const tenure = [6, 9, 12][i % 3];
      const emiAmt = Math.ceil(financed / tenure);

      const startDate = new Date("2024-07-01");
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + tenure);

      let contractStatus: "active" | "completed" | "overdue" | "draft" = "active";
      if (i >= 30 && i < 40) contractStatus = "completed";
      if (i >= 40 && i < 50) contractStatus = i < 45 ? "overdue" : "draft";

      const [contract] = await db.insert(emiContracts).values({
        contractId: generateId("CON"),
        customerId: customerRecords[i].id,
        deviceId: device.id,
        principalAmount: price.toFixed(2),
        downPayment: downPayment.toFixed(2),
        financedAmount: financed.toFixed(2),
        interestType: "zero",
        interestRate: "0",
        processingFee: "0",
        totalPayable: financed.toFixed(2),
        emiAmount: emiAmt.toFixed(2),
        numberOfInstallments: tenure,
        startDate: startDate.toISOString().split("T")[0],
        endDate: endDate.toISOString().split("T")[0],
        dueDay: 5,
        status: contractStatus,
        createdBy: admin.id,
      }).returning();
      contractRecords.push(contract);

      // Generate installments
      for (let j = 1; j <= tenure; j++) {
        const dueDate = new Date(startDate);
        dueDate.setMonth(dueDate.getMonth() + j);
        dueDate.setDate(5);
        const amt = j === tenure ? (financed - emiAmt * (tenure - 1)) : emiAmt;

        let instStatus: "paid" | "overdue" | "upcoming" = "upcoming";
        let paidAmount = "0";
        let remaining = amt.toFixed(2);
        let paidDate = null;

        const today = new Date();
        if (contractStatus === "completed") {
          instStatus = "paid";
          paidAmount = amt.toFixed(2);
          remaining = "0";
          paidDate = dueDate.toISOString().split("T")[0];
        } else if (dueDate < today && j <= (tenure - 2)) {
          if (contractStatus === "overdue" && j > (tenure - 4)) {
            instStatus = "overdue";
          } else {
            instStatus = "paid";
            paidAmount = amt.toFixed(2);
            remaining = "0";
            paidDate = dueDate.toISOString().split("T")[0];
          }
        } else if (dueDate < today) {
          instStatus = "overdue";
        }

        await db.insert(emiInstallments).values({
          contractId: contract.id,
          installmentNumber: j,
          dueDate: dueDate.toISOString().split("T")[0],
          amount: amt.toFixed(2),
          principalComponent: amt.toFixed(2),
          interestComponent: "0",
          paidAmount,
          remainingAmount: remaining,
          status: instStatus,
          paidDate,
        });

        // Create payment records for paid installments
        if (instStatus === "paid") {
          await db.insert(payments).values({
            transactionId: generateId("TXN"),
            customerId: customerRecords[i].id,
            contractId: contract.id,
            amount: amt.toFixed(2),
            paymentMethod: ["upi", "bank_transfer", "cash"][j % 3],
            gateway: "manual",
            status: "paid",
            type: "payment",
            createdBy: admin.id,
            paidAt: paidDate ? new Date(paidDate) : new Date(),
          });
        }
      }
    }

    // Create call logs
    const callTypes = ["EMI Reminder", "Due Today", "Overdue", "Promise-to-Pay Follow-up", "Payment Confirmation"];
    const callStatuses: Array<"completed" | "no_answer" | "busy" | "connected" | "scheduled"> = ["completed", "no_answer", "busy", "connected", "scheduled"];
    const outcomes: Array<"promise_to_pay" | "payment_received" | "callback_requested" | "no_answer" | "busy"> = ["promise_to_pay", "payment_received", "callback_requested", "no_answer", "busy"];

    for (let i = 0; i < 100; i++) {
      const custIdx = i % 50;
      const agentIdx = i % agents.length;
      const callDate = new Date(Date.now() - (i * 86400000 * 0.5));
      const callStatus = callStatuses[i % callStatuses.length];

      await db.insert(callLogs).values({
        customerId: customerRecords[custIdx].id,
        agentId: agents[agentIdx].id,
        contractId: contractRecords[custIdx].id,
        callType: callTypes[i % callTypes.length],
        phoneNumber: customerRecords[custIdx].mobile,
        status: callStatus,
        outcome: callStatus === "completed" || callStatus === "connected" ? outcomes[i % outcomes.length] : null,
        duration: callStatus === "completed" ? 60 + (i * 17 % 300) : callStatus === "no_answer" ? 0 : 30,
        startTime: callDate,
        endTime: new Date(callDate.getTime() + (60 + (i * 17 % 300)) * 1000),
        priority: i % 4 === 0 ? "high" : "medium",
        notes: i % 3 === 0 ? "Customer was cooperative" : null,
      });
    }

    // Create promise-to-pay records
    for (let i = 0; i < 15; i++) {
      const custIdx = (i * 3) % 50;
      const promiseDate = new Date(Date.now() + (i - 5) * 86400000);

      await db.insert(promiseToPay).values({
        customerId: customerRecords[custIdx].id,
        contractId: contractRecords[custIdx].id,
        agentId: agents[i % agents.length].id,
        promisedAmount: (2000 + i * 500).toFixed(2),
        promiseDate: promiseDate.toISOString().split("T")[0],
        status: i < 5 ? "fulfilled" : i < 10 ? "active" : "broken",
        notes: `Customer promised to pay by ${promiseDate.toLocaleDateString()}`,
      });
    }

    // Create collection tasks
    for (let i = 0; i < 20; i++) {
      const custIdx = (i * 2) % 50;
      await db.insert(collectionTasks).values({
        customerId: customerRecords[custIdx].id,
        contractId: contractRecords[custIdx].id,
        agentId: agents[i % agents.length].id,
        taskType: ["call_reminder", "ptp_follow_up", "overdue_collection", "escalation"][i % 4],
        priority: i < 5 ? "critical" : i < 10 ? "high" : "medium",
        status: i < 8 ? "pending" : i < 15 ? "completed" : "in_progress",
        dueDate: new Date(Date.now() + (i - 5) * 86400000).toISOString().split("T")[0],
        notes: `Follow up on overdue EMI for customer`,
      });
    }

    // Create automation rules
    const rules = [
      { name: "D-7 Reminder", triggerType: "emi_due", triggerDays: -7, channel: "sms", desc: "Send SMS reminder 7 days before due date" },
      { name: "D-3 Reminder", triggerType: "emi_due", triggerDays: -3, channel: "whatsapp", desc: "Send WhatsApp reminder 3 days before" },
      { name: "D-1 Payment Reminder", triggerType: "emi_due", triggerDays: -1, channel: "sms", desc: "Send payment reminder 1 day before" },
      { name: "Due Day Notification", triggerType: "emi_due", triggerDays: 0, channel: "sms", desc: "Send due-today notification" },
      { name: "D+1 Overdue Reminder", triggerType: "emi_overdue", triggerDays: 1, channel: "call", desc: "Send overdue reminder" },
      { name: "D+3 Collection Task", triggerType: "emi_overdue", triggerDays: 3, channel: "call", desc: "Create collection task" },
      { name: "D+7 Manager Escalation", triggerType: "emi_overdue", triggerDays: 7, channel: "email", desc: "Escalate to manager" },
    ];

    for (const rule of rules) {
      await db.insert(automationRules).values({
        name: rule.name,
        description: rule.desc,
        triggerType: rule.triggerType,
        triggerDays: rule.triggerDays,
        channel: rule.channel,
        isActive: true,
        maxRetries: 3,
        priority: Math.abs(rule.triggerDays),
        createdBy: admin.id,
        conditions: { customerStatus: ["active", "overdue"], dndEnabled: false },
        actions: { type: rule.channel, template: rule.name },
      });
    }

    // Create message templates
    const templates = [
      { name: "EMI Upcoming", channel: "sms", content: "Dear {{customer_name}}, your EMI of {{emi_amount}} is due on {{due_date}}. Please ensure timely payment. {{business_name}}" },
      { name: "EMI Due Tomorrow", channel: "sms", content: "Dear {{customer_name}}, your EMI of {{emi_amount}} is due tomorrow ({{due_date}}). Please make the payment on time. {{business_name}}" },
      { name: "EMI Due Today", channel: "sms", content: "Dear {{customer_name}}, your EMI of {{emi_amount}} is due today. Please make the payment to avoid any inconvenience. {{business_name}}" },
      { name: "EMI Overdue", channel: "sms", content: "Dear {{customer_name}}, your EMI of {{emi_amount}} was due on {{due_date}} and is now {{days_overdue}} days overdue. Delayed payment may have consequences under your agreement. {{business_name}}" },
      { name: "Payment Received", channel: "sms", content: "Dear {{customer_name}}, payment of {{emi_amount}} received. Thank you! {{business_name}}" },
      { name: "Payment Link", channel: "whatsapp", content: "Dear {{customer_name}}, click to pay your EMI: {{payment_link}}. Amount: {{emi_amount}}. {{business_name}}" },
    ];

    for (const tmpl of templates) {
      await db.insert(messageTemplates).values({
        name: tmpl.name,
        channel: tmpl.channel,
        content: tmpl.content,
        variables: ["customer_name", "emi_amount", "due_date", "days_overdue", "payment_link", "business_name"],
        isActive: true,
        approvalStatus: "approved",
        createdBy: admin.id,
      });
    }

    // Create compliance settings
    const compSettings = [
      { key: "calling_hours", value: { start: "09:00", end: "18:00", timezone: "Asia/Kolkata" } },
      { key: "max_calls_per_day", value: { limit: 3 } },
      { key: "max_retries", value: { limit: 5 } },
      { key: "retry_interval_hours", value: { hours: 4 } },
      { key: "recording_enabled", value: { enabled: true, disclosure: true, retention_days: 90 } },
      { key: "opt_out_behavior", value: { stop_all: true, allow_critical: false } },
      { key: "communication_channels", value: { sms: true, whatsapp: true, call: true, email: true } },
    ];

    for (const setting of compSettings) {
      await db.insert(complianceSettings).values({
        settingKey: setting.key,
        settingValue: setting.value,
        updatedBy: admin.id,
      });
    }

    return NextResponse.json({ message: "Database seeded successfully", counts: { users: 13, customers: 50, contracts: 50, calls: 100, payments: "multiple" } });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json({ error: "Failed to seed database", details: String(error) }, { status: 500 });
  }
}

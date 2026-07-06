// Core message/response contracts
export interface ContractMessage {
  Service: string;
  Action: string;
  data?: unknown;
}

export interface ContractErrorShape {
  code: number;
  message: string;
}

export interface ContractResponse<T = unknown> {
  success?: T;
  error?: ContractErrorShape;
  events?: ContractEvent[];
}

export interface ContractEvent {
  type: string;
  [key: string]: unknown;
}

// ABI descriptors
export interface AbiMethodDesc {
  service: string;
  action: string;
  params: string[];
}
export interface AbiDescriptor {
  methods: AbiMethodDesc[];
  events: string[];
}

// Backend enums
export type EmployeeStatus = 'ACTIVE' | 'SUSPENDED' | 'TERMINATED';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELED';
export type LeaveType = 'ANNUAL' | 'SICK' | 'UNPAID' | 'OTHER' | string;
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'REMOTE' | 'HOLIDAY' | string;
export type PayrollStatus = 'GENERATED' | 'PAID';

// Tables (mirroring DB columns)
export interface Department {
  Id: number;
  Name: string;
  Description: string | null;
  ManagerAddress: string | null;
  Active: number; // 1/0
  CreatedAt: number;
  UpdatedAt: number;
}

export interface Employee {
  Id: number;
  AccountAddress: string;
  FullName: string;
  Email: string;
  DepartmentId: number;
  Position: string;
  ManagerAddress: string;
  StartDate: number;
  Salary: number;
  Status: EmployeeStatus;
  Metadata: string | null; // JSON string in DB
  DocumentHashes: string | null; // JSON array string
  CreatedAt: number;
  UpdatedAt: number;
}

export interface LeaveRequest {
  Id: number;
  EmployeeId: number;
  StartDate: number;
  EndDate: number;
  LeaveType: string;
  Reason: string;
  Status: LeaveStatus;
  Reviewer: string | null;
  ReviewedAt: number | null;
  CreatedAt: number;
}

export interface AttendanceRecord {
  Id: number;
  EmployeeId: number;
  DateTs: number;
  Status: AttendanceStatus;
  CheckInTime: number | null;
  CheckOutTime: number | null;
  Notes: string | null;
}

export interface PayrollRow {
  Id: number;
  PeriodStart: number;
  PeriodEnd: number;
  EmployeeId: number;
  BaseSalary: number;
  ProratedAmount: number;
  Deductions: number;
  Bonuses: number;
  NetPay: number;
  Status: PayrollStatus;
  PaidAt: number | null;
}

export interface ListResponse<T> {
  items: T[];
  offset: number;
  limit: number;
}

// Inputs for actions
export interface CreateDepartmentInput { name: string; description?: string; managerAddress: string }
export interface UpdateDepartmentInput { departmentId: number; name?: string; description?: string; managerAddress?: string }
export interface SetDepartmentActiveInput { departmentId: number; active: boolean }
export interface GetDepartmentInput { departmentId: number }
export interface ListDepartmentsInput { offset?: number; limit?: number }

export interface AddEmployeeInput {
  accountAddress: string;
  fullName: string;
  email: string;
  departmentId: number;
  position: string;
  managerAddress: string;
  startDate: number;
  salary: number;
  metadata?: Record<string, unknown>;
  documentHashes?: string[];
}
export interface UpdateEmployeeInput {
  employeeId: number;
  fullName?: string;
  email?: string;
  position?: string;
  managerAddress?: string;
  salary?: number;
  metadata?: Record<string, unknown>;
  documentHashes?: string[];
}
export interface DeactivateEmployeeInput { employeeId: number; reason?: string }
export interface ReassignManagerInput { employeeId: number; newManagerAddress: string }
export interface GetEmployeeByIdInput { employeeId: number }
export interface GetEmployeeByAddressInput { address: string }
export interface ListEmployeesInput { departmentId?: number; status?: EmployeeStatus | string; offset?: number; limit?: number }

export interface SubmitLeaveInput { employeeId: number; startDate: number; endDate: number; leaveType: LeaveType; reason: string }
export interface CancelLeaveInput { requestId: number }
export interface ApproveLeaveInput { requestId: number }
export interface RejectLeaveInput { requestId: number; reason: string }
export interface ListLeaveRequestsInput { status?: LeaveStatus | string; employeeId?: number; offset?: number; limit?: number }

export interface RecordAttendanceInput { employeeId: number; date: number; status: AttendanceStatus; checkInTime?: number; checkOutTime?: number; notes?: string }
export interface BatchRecordAttendanceInput { records: RecordAttendanceInput[] }
export interface ListAttendanceInput { employeeId?: number; startDate?: number; endDate?: number; offset?: number; limit?: number }

export interface GeneratePayrollInput { periodStart: number; periodEnd: number }
export interface MarkPayrollPaidInput { payrollId: number; txRef?: string }
export interface GetPayrollByIdInput { payrollId: number }
export interface ListPayrollsInput { employeeId?: number; periodStart?: number; periodEnd?: number; status?: PayrollStatus | string; offset?: number; limit?: number }
export interface ListMyPayrollsInput { offset?: number; limit?: number }

export interface RoleProbe {
  canHR: boolean;
  isManager: boolean;
  isEmployee: boolean;
}

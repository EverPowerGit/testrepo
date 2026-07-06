import ContractService from './contract-service';
import type {
  AbiDescriptor,
  ContractEvent,
  RoleProbe,
  CreateDepartmentInput, UpdateDepartmentInput, SetDepartmentActiveInput, GetDepartmentInput, ListDepartmentsInput, Department,
  AddEmployeeInput, UpdateEmployeeInput, DeactivateEmployeeInput, ReassignManagerInput, GetEmployeeByIdInput, GetEmployeeByAddressInput, ListEmployeesInput, Employee,
  SubmitLeaveInput, CancelLeaveInput, ApproveLeaveInput, RejectLeaveInput, ListLeaveRequestsInput, LeaveRequest,
  RecordAttendanceInput, BatchRecordAttendanceInput, ListAttendanceInput, AttendanceRecord,
  GeneratePayrollInput, MarkPayrollPaidInput, GetPayrollByIdInput, ListPayrollsInput, ListMyPayrollsInput, PayrollRow,
  ListResponse,
} from '../types';

export default class ApiService {
  private static instance: ApiService;
  private readonly contract = ContractService.getInstance();

  static getInstance(): ApiService {
    if (!ApiService.instance) ApiService.instance = new ApiService();
    return ApiService.instance;
  }

  getPublicKeyHex(): string | null { return this.contract.getPublicKeyHex(); }
  subscribeEvents(cb: (e: ContractEvent) => void): () => void { return this.contract.subscribeToEvents(cb); }
  async getABI(): Promise<AbiDescriptor | null> { return this.contract.getABI(); }

  // Role probing heuristics (see explanation)
  async detectRoles(): Promise<RoleProbe> {
    let canHR = false; let isManager = false;
    try { await this.contract.submit({ Service: 'DEPARTMENT', Action: 'ListDepartments', data: { offset: 0, limit: 1 } }); canHR = true; } catch (e: any) {
      const code = e?.code ?? e?.message?.code; if (code === 403) canHR = false; else canHR = false;
    }
    if (canHR) {
      isManager = true;
    } else {
      try { await this.contract.submit({ Service: 'LEAVE', Action: 'ApproveLeave', data: { requestId: 0 } }); isManager = true; }
      catch (e: any) { const code = e?.code ?? e?.message?.code; if (code === 400) isManager = true; else isManager = false; }
    }
    return { canHR, isManager, isEmployee: true };
  }

  // Departments
  async createDepartment(input: CreateDepartmentInput): Promise<{ departmentId: number }> {
    return this.contract.submit({ Service: 'DEPARTMENT', Action: 'CreateDepartment', data: input }) as Promise<{ departmentId: number }>;
  }
  async updateDepartment(input: UpdateDepartmentInput): Promise<{ updated: boolean }> {
    return this.contract.submit({ Service: 'DEPARTMENT', Action: 'UpdateDepartment', data: input }) as Promise<{ updated: boolean }>;
  }
  async setDepartmentActive(input: SetDepartmentActiveInput): Promise<{ updated: boolean }> {
    return this.contract.submit({ Service: 'DEPARTMENT', Action: 'SetDepartmentActive', data: input }) as Promise<{ updated: boolean }>;
  }
  async getDepartment(input: GetDepartmentInput): Promise<Department> {
    return this.contract.submit({ Service: 'DEPARTMENT', Action: 'GetDepartment', data: input }) as Promise<Department>;
  }
  async listDepartments(input: ListDepartmentsInput): Promise<ListResponse<Department>> {
    return this.contract.submit({ Service: 'DEPARTMENT', Action: 'ListDepartments', data: input }) as Promise<ListResponse<Department>>;
  }

  // Employees
  async addEmployee(input: AddEmployeeInput): Promise<{ employeeId: number }> {
    return this.contract.submit({ Service: 'EMPLOYEE', Action: 'AddEmployee', data: input }) as Promise<{ employeeId: number }>;
  }
  async updateEmployee(input: UpdateEmployeeInput): Promise<{ updated: boolean }> {
    return this.contract.submit({ Service: 'EMPLOYEE', Action: 'UpdateEmployee', data: input }) as Promise<{ updated: boolean }>;
  }
  async deactivateEmployee(input: DeactivateEmployeeInput): Promise<{ updated: boolean }> {
    return this.contract.submit({ Service: 'EMPLOYEE', Action: 'DeactivateEmployee', data: input }) as Promise<{ updated: boolean }>;
  }
  async reassignManager(input: ReassignManagerInput): Promise<{ updated: boolean }> {
    return this.contract.submit({ Service: 'EMPLOYEE', Action: 'ReassignManager', data: input }) as Promise<{ updated: boolean }>;
  }
  async getEmployeeById(input: GetEmployeeByIdInput): Promise<Employee> {
    return this.contract.submit({ Service: 'EMPLOYEE', Action: 'GetEmployeeById', data: input }) as Promise<Employee>;
  }
  async getEmployeeByAddress(input: GetEmployeeByAddressInput): Promise<Employee> {
    return this.contract.submit({ Service: 'EMPLOYEE', Action: 'GetEmployeeByAddress', data: input }) as Promise<Employee>;
  }
  async listEmployees(input: ListEmployeesInput): Promise<ListResponse<Employee>> {
    return this.contract.submit({ Service: 'EMPLOYEE', Action: 'ListEmployees', data: input }) as Promise<ListResponse<Employee>>;
  }

  // Leave
  async submitLeave(input: SubmitLeaveInput): Promise<{ requestId: number }> {
    return this.contract.submit({ Service: 'LEAVE', Action: 'SubmitLeave', data: input }) as Promise<{ requestId: number }>;
  }
  async cancelLeave(input: CancelLeaveInput): Promise<{ updated: boolean }> {
    return this.contract.submit({ Service: 'LEAVE', Action: 'CancelLeave', data: input }) as Promise<{ updated: boolean }>;
  }
  async approveLeave(input: ApproveLeaveInput): Promise<{ updated: boolean }> {
    return this.contract.submit({ Service: 'LEAVE', Action: 'ApproveLeave', data: input }) as Promise<{ updated: boolean }>;
  }
  async rejectLeave(input: RejectLeaveInput): Promise<{ updated: boolean }> {
    return this.contract.submit({ Service: 'LEAVE', Action: 'RejectLeave', data: input }) as Promise<{ updated: boolean }>;
  }
  async listLeaveRequests(input: ListLeaveRequestsInput): Promise<ListResponse<LeaveRequest>> {
    return this.contract.submit({ Service: 'LEAVE', Action: 'ListLeaveRequests', data: input }) as Promise<ListResponse<LeaveRequest>>;
  }

  // Attendance
  async recordAttendance(input: RecordAttendanceInput): Promise<{ recordId: number }> {
    return this.contract.submit({ Service: 'ATTENDANCE', Action: 'RecordAttendance', data: input }) as Promise<{ recordId: number }>;
  }
  async batchRecordAttendance(input: BatchRecordAttendanceInput): Promise<{ recorded: number }> {
    return this.contract.submit({ Service: 'ATTENDANCE', Action: 'BatchRecordAttendance', data: input }) as Promise<{ recorded: number }>;
  }
  async listAttendance(input: ListAttendanceInput): Promise<ListResponse<AttendanceRecord>> {
    return this.contract.submit({ Service: 'ATTENDANCE', Action: 'ListAttendance', data: input }) as Promise<ListResponse<AttendanceRecord>>;
  }

  // Payroll
  async generatePayroll(input: GeneratePayrollInput): Promise<{ generated: number; items: { payrollId: number; employeeId: number; net: number }[] }> {
    return this.contract.submit({ Service: 'PAYROLL', Action: 'GeneratePayroll', data: input }) as Promise<{ generated: number; items: { payrollId: number; employeeId: number; net: number }[] }>;
  }
  async markPayrollPaid(input: MarkPayrollPaidInput): Promise<{ updated: boolean }> {
    return this.contract.submit({ Service: 'PAYROLL', Action: 'MarkPayrollPaid', data: input }) as Promise<{ updated: boolean }>;
  }
  async getPayrollById(input: GetPayrollByIdInput): Promise<PayrollRow> {
    return this.contract.submit({ Service: 'PAYROLL', Action: 'GetPayrollById', data: input }) as Promise<PayrollRow>;
  }
  async listPayrolls(input: ListPayrollsInput): Promise<ListResponse<PayrollRow>> {
    return this.contract.submit({ Service: 'PAYROLL', Action: 'ListPayrolls', data: input }) as Promise<ListResponse<PayrollRow>>;
  }
  async listMyPayrolls(input: ListMyPayrollsInput): Promise<ListResponse<PayrollRow>> {
    return this.contract.submit({ Service: 'PAYROLL', Action: 'ListMyPayrolls', data: input }) as Promise<ListResponse<PayrollRow>>;
  }
}

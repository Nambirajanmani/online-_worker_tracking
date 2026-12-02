import React, { useEffect, useState } from "react";
import {
  FaBriefcase,
  FaCheck,
  FaCopy,
  FaEdit,
  FaEye,
  FaEyeSlash,
  FaFilter,
  FaKey,
  FaLock,
  FaPlus,
  FaSearch,
  FaTimes,
  FaTrash,
  FaUser
} from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import AdminLayout from "../../components/admin/AdminLayout";
import {
  createEmployee,
  deleteEmployee,
  fetchEmployees,
  updateEmployee,
  toggleEmployeeStatus
} from "../../store/slices/employeeSlice";
import { fetchTaskStats as fetchStats } from "../../store/slices/taskSlice";
import { api } from "../../lib/api";

const emptyForm = {
  employeeCode: "",
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  department: "",
  position: "",
  phone: "",
  joiningDate: "",
  endDate: "",
  salary: ""
};

const departmentsList = [
  "Management",
  "IT",
  "Software Development",
  "UI/UX Design",
  "Quality Assurance (QA)",
  "DevOps / Cloud",
  "IT Support",
  "Business Analysis",
  "Data Science / AI-ML",
  "HR",
  "Sales",
  "Marketing",
  "Finance"
];

const errorInputClass = "!border-rose-400 !ring-rose-200 focus:!border-rose-500 focus:!ring-rose-300";

// Random password with at least one lowercase, uppercase, digit and symbol.
// Ambiguous characters (0/O, 1/l/I) are left out so it is easy to read out to an employee.
const generatePassword = (length = 12) => {
  const sets = ["abcdefghijkmnpqrstuvwxyz", "ABCDEFGHJKLMNPQRSTUVWXYZ", "23456789", "@#$%&*!?"];
  const all = sets.join("");
  const random = (max) => {
    const buffer = new Uint32Array(1);
    window.crypto.getRandomValues(buffer);
    return buffer[0] % max;
  };
  const chars = sets.map((set) => set[random(set.length)]);
  while (chars.length < length) chars.push(all[random(all.length)]);
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = random(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
};

const FieldLabel = ({ children }) => (
  <label className="mb-1 block text-sm font-medium text-slate-700">{children}</label>
);

const FieldError = ({ message }) =>
  message ? (
    <p className="mt-1 flex items-center gap-1 text-xs text-rose-500">
      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
      </svg>
      {message}
    </p>
  ) : null;

const FormSection = ({ icon, title, single = false, children }) => (
  <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
    <h3 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-600">{icon}</span>
      {title}
    </h3>
    <div className={single ? "space-y-4" : "grid grid-cols-1 gap-4 sm:grid-cols-2"}>{children}</div>
  </section>
);

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Clipboard API needs HTTPS or localhost; fall back to a temporary textarea.
    const textarea = document.createElement("textarea");
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  }
};

// Shows the password the admin last assigned to an employee. Fetched only when "Show" is clicked.
const StoredPassword = ({ employeeId, dark = false }) => {
  const [state, setState] = useState({ status: "hidden", password: null });
  const [copied, setCopied] = useState(false);

  const reveal = async () => {
    setState({ status: "loading", password: null });
    try {
      const response = await api.get(`/admin/employees/${employeeId}/password`);
      const password = response.data?.data?.password || null;
      setState({ status: password ? "shown" : "missing", password });
    } catch {
      setState({ status: "error", password: null });
    }
  };

  const hide = () => {
    setState({ status: "hidden", password: null });
    setCopied(false);
  };

  const copy = async () => {
    await copyText(state.password);
    setCopied(true);
  };

  const box = dark
    ? "bg-slate-950/60 ring-white/10 text-slate-100"
    : "bg-slate-50 ring-slate-200 text-slate-900";
  const button = dark
    ? "bg-slate-700 text-white hover:bg-slate-600"
    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100";
  const muted = dark ? "text-slate-400" : "text-slate-500";

  return (
    <div>
      <div className={`flex items-center gap-2 rounded-xl px-3 py-2 ring-1 ${box}`}>
        {state.status === "missing" ? (
          <span className={`flex-1 truncate text-sm italic ${muted}`}>Not saved for this employee</span>
        ) : (
          <span className="flex-1 truncate font-mono text-sm tracking-wide">
            {state.status === "shown" ? state.password : "••••••••••"}
          </span>
        )}
        {state.status === "missing" ? null : state.status === "shown" ? (
          <>
            <button type="button" onClick={copy} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${button}`}>
              {copied ? <FaCheck className="text-emerald-500" /> : <FaCopy />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button type="button" onClick={hide} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${button}`}>
              <FaEyeSlash /> Hide
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={reveal}
            disabled={state.status === "loading"}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-60 ${button}`}
          >
            <FaEye /> {state.status === "loading" ? "Loading…" : "Show"}
          </button>
        )}
      </div>
      {state.status === "missing" && (
        <p className={`mt-1.5 text-xs ${muted}`}>
          This employee's password was set before passwords could be viewed, so it can't be shown. Set a new
          password in Edit and click Save changes. After that, Show will display it.
        </p>
      )}
      {state.status === "error" && <p className="mt-1.5 text-xs text-rose-500">Couldn't load the password. Try again.</p>}
    </div>
  );
};

const Employees = () => {
  const dispatch = useDispatch();
  const { employees, loading } = useSelector((state) => state.employees);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [viewingEmployee, setViewingEmployee] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const updateField = (field, rawValue) => {
    let value = rawValue;
    if (field === "firstName" || field === "lastName") value = value.replace(/[^a-zA-Z\s]/g, "");
    if (field === "phone") value = value.replace(/[^0-9]/g, "").slice(0, 10);
    if (field === "salary") value = value.replace(/[^0-9]/g, "");
    if (field === "password") setCopied(false);
    setFormData((current) => ({ ...current, [field]: value }));
    if (formErrors[field]) setFormErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const renderField = (label, field, { type = "text", placeholder = "", prefix } = {}) => (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="relative">
        {prefix && (
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">{prefix}</span>
        )}
        <input
          type={type}
          name={`employee-${field}`}
          autoComplete="off"
          inputMode={field === "salary" || field === "phone" ? "numeric" : undefined}
          value={formData[field]}
          onChange={(event) => updateField(field, event.target.value)}
          placeholder={placeholder}
          maxLength={field === "phone" ? 10 : undefined}
          className={`input-field ${prefix ? "!pl-9" : ""} ${formErrors[field] ? errorInputClass : ""}`}
        />
      </div>
      <FieldError message={formErrors[field]} />
    </div>
  );

  const handleGeneratePassword = () => {
    updateField("password", generatePassword());
    setShowPassword(true);
  };

  const handleCopyPassword = async () => {
    if (!formData.password) return;
    await copyText(formData.password);
    setCopied(true);
  };

  useEffect(() => {
    dispatch(fetchEmployees());
  }, [dispatch]);

  const filteredEmployees = employees.filter((employee) => {
    const matchesSearch = `${employee.first_name || ""} ${employee.last_name || ""} ${employee.email || ""} ${employee.department || ""} ${employee.employee_code || ""}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesDept = selectedDepartment ? employee.department === selectedDepartment : true;
    return matchesSearch && matchesDept;
  });

  const totalRows = filteredEmployees.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * pageSize;
  const pagedEmployees = filteredEmployees.slice(pageStart, pageStart + pageSize);

  // Go back to the first page whenever the search, department filter or page size changes.
  useEffect(() => {
    setPage(1);
  }, [searchTerm, selectedDepartment, pageSize]);

  const validateForm = () => {
    const errors = {};
    if (!formData.employeeCode.trim()) errors.employeeCode = "Employee ID is required";
    if (!formData.firstName.trim()) errors.firstName = "First name is required";
    else if (!/^[a-zA-Z\s]+$/.test(formData.firstName)) errors.firstName = "Only letters and spaces allowed";
    if (!formData.lastName.trim()) errors.lastName = "Last name is required";
    else if (!/^[a-zA-Z\s]+$/.test(formData.lastName)) errors.lastName = "Only letters and spaces allowed";
    if (!formData.email.trim()) errors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) errors.email = "Enter a valid email address";
    if (!editingEmployee && !formData.password) errors.password = "Password is required";
    else if (formData.password && formData.password.trim().length < 6) errors.password = "Password must be at least 6 characters";
    if (formData.phone && formData.phone.length !== 10) errors.phone = "Phone number must be exactly 10 digits";
    if (formData.salary && !/^\d+$/.test(formData.salary)) errors.salary = "Salary must be a whole number";
    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validateForm();
    setFormErrors(errors);
    if (Object.keys(errors).length > 0 || saving) return;

    const action = editingEmployee
      ? updateEmployee({ id: editingEmployee.id, data: formData })
      : createEmployee(formData);

    setSaving(true);
    const result = await dispatch(action);
    setSaving(false);
    if (!result.type.endsWith("/rejected")) {
      setShowModal(false);
      setEditingEmployee(null);
      setFormData(emptyForm);
      setFormErrors({});
      setShowPassword(false);
      setCopied(false);
    }
  };

  const handleEdit = (employee) => {
    setEditingEmployee(employee);
    setFormData({
      employeeCode: employee.employee_code || "",
      firstName: employee.first_name || "",
      lastName: employee.last_name || "",
      email: employee.email || "",
      password: "",
      department: employee.department || "",
      position: employee.position || "",
      phone: employee.phone || "",
      joiningDate: employee.joining_date?.split("T")[0] || "",
      endDate: employee.end_date?.split("T")[0] || "",
      salary: employee.salary ? String(parseInt(employee.salary, 10)) : ""
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this employee?")) {
      await dispatch(deleteEmployee(id));
    }
  };

  const handleToggleStatus = async (employee) => {
    const action = employee.is_active ? "deactivate" : "activate";
    const confirmed = window.confirm(`Are you sure you want to ${action} this employee?`);

    if (confirmed) {
      const result = await dispatch(toggleEmployeeStatus(employee));
      if (!result.type.endsWith("/rejected")) {
        dispatch(fetchStats());
      }
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingEmployee(null);
    setFormData(emptyForm);
    setFormErrors({});
    setShowPassword(false);
    setCopied(false);
  };

  return (
    <AdminLayout>
      <div className="p-3 sm:p-6">
        <div className="mb-4 sm:mb-6 flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900">Employees</h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">Manage employee records, onboarding details, and status.</p>
          </div>
          <button type="button" className="btn-primary inline-flex items-center justify-center !px-5 !py-2.5 !text-sm" onClick={() => setShowModal(true)}>
            <FaPlus className="mr-2" /> Add Employee
          </button>
        </div>

        <div className="mb-4 sm:mb-6 rounded-xl sm:rounded-[1.5rem] bg-white p-3.5 sm:p-4 shadow-sm ring-1 ring-slate-200">
          <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by name, email, or employee ID"
                className="input-field pl-11 text-sm sm:text-base !py-2.5 sm:!py-3"
              />
            </div>
            <div className="flex items-center gap-2">
              <FaFilter className="text-slate-400 hidden sm:block" />
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="input-field text-sm !py-2.5 sm:!py-3 !w-full sm:!w-64"
              >
                <option value="">All Departments</option>
                {departmentsList.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl sm:rounded-[1.5rem] bg-white shadow-sm ring-1 ring-slate-200">
          {/* The table scrolls inside this box so the heading row can stay pinned at the top. */}
          <div className="max-h-[calc(100vh-21rem)] min-h-[16rem] overflow-auto">
            <table className="min-w-[650px] w-full divide-y divide-slate-200">
              <thead>
                <tr>
                  {["Employee", "Employee ID", "Department", "Position", "Email", "Status", "Actions"].map((heading) => (
                    <th
                      key={heading}
                      className="sticky top-0 z-10 whitespace-nowrap bg-slate-50 px-4 py-3 sm:px-6 sm:py-4 text-left text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 shadow-[inset_0_-1px_0_#e2e8f0]"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-10 text-center">
                      <div className="spinner mx-auto" />
                    </td>
                  </tr>
                ) : pagedEmployees.length ? (
                  pagedEmployees.map((employee) => (
                    <tr key={employee.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-sky-600 font-semibold text-white text-xs sm:text-sm flex-shrink-0">
                            {employee.first_name?.[0]}
                            {employee.last_name?.[0]}
                          </div>
                          <div>
                            <p className="font-medium text-sm sm:text-base text-slate-900">
                              {employee.first_name} {employee.last_name}
                            </p>
                            <p className="text-xs sm:text-sm text-slate-500">{employee.employee_code || "No code"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm text-slate-600">{employee.employee_code || "N/A"}</td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm text-slate-600">{employee.department || "N/A"}</td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm text-slate-600">{employee.position || "N/A"}</td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4 text-xs sm:text-sm text-slate-600">{employee.email}</td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(employee)}
                          className={`inline-flex rounded-full px-2.5 py-0.5 sm:px-3 sm:py-1 text-xs font-semibold transition-colors hover:opacity-80 ${
                            employee.is_active ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {employee.is_active ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td className="px-4 py-3 sm:px-6 sm:py-4">
                        <div className="flex items-center gap-3">
                          <button type="button" title="View" className="text-emerald-600 hover:text-emerald-700" onClick={() => setViewingEmployee(employee)}>
                            <FaEye />
                          </button>
                          <button type="button" title="Edit" className="text-sky-600 hover:text-sky-700" onClick={() => handleEdit(employee)}>
                            <FaEdit />
                          </button>
                          <button type="button" title="Delete" className="text-rose-600 hover:text-rose-700" onClick={() => handleDelete(employee.id)}>
                            <FaTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="px-6 py-10 text-center text-slate-500">
                      No employees found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                Total rows: <span className="font-semibold text-slate-900">{totalRows}</span>
              </span>
              <label className="flex items-center gap-2">
                Rows per page
                <select
                  value={pageSize}
                  onChange={(event) => setPageSize(Number(event.target.value))}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm text-slate-700"
                >
                  {[12, 24, 96].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flex items-center gap-2">
              <span className="mr-1">
                {totalRows ? `${pageStart + 1}–${Math.min(pageStart + pageSize, totalRows)} of ${totalRows}` : "0 of 0"}
              </span>
              <button
                type="button"
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage <= 1}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <span className="px-1">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage >= totalPages}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-4">
            <form
              onSubmit={handleSubmit}
              noValidate
              autoComplete="off"
              className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-slate-50 shadow-2xl ring-1 ring-slate-200 sm:rounded-[1.5rem]"
            >
              {/* Header */}
              <div className="flex items-center gap-4 border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-sky-600 text-base font-semibold uppercase text-white">
                  {editingEmployee
                    ? `${formData.firstName?.[0] || ""}${formData.lastName?.[0] || ""}` || <FaUser />
                    : <FaPlus />}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-lg font-semibold text-slate-900 sm:text-xl">
                    {editingEmployee
                      ? `Edit ${[formData.firstName, formData.lastName].filter(Boolean).join(" ") || "employee"}`
                      : "Add employee"}
                  </h2>
                  <p className="truncate text-xs text-slate-500 sm:text-sm">
                    {editingEmployee
                      ? `Employee ID ${formData.employeeCode || "—"} · ${formData.email || "no email"}`
                      : "Fill in the details below to create an account."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close"
                  className="rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                >
                  <FaTimes />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
                <FormSection icon={<FaUser />} title="Personal details">
                  {renderField("Employee ID", "employeeCode")}
                  {renderField("Email", "email", { type: "email" })}
                  {renderField("First name", "firstName")}
                  {renderField("Last name", "lastName")}
                  {renderField("Phone", "phone", { type: "tel", placeholder: "10-digit number" })}
                </FormSection>

                <FormSection icon={<FaBriefcase />} title="Job details">
                  <div>
                    <FieldLabel>Department</FieldLabel>
                    <select
                      value={formData.department}
                      onChange={(event) => updateField("department", event.target.value)}
                      className="input-field"
                    >
                      <option value="">Select department</option>
                      {departmentsList.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                  {renderField("Position", "position", { placeholder: "e.g. Frontend Developer" })}
                  {renderField("Joining date", "joiningDate", { type: "date" })}
                  {renderField("End date", "endDate", { type: "date" })}
                  {renderField("Salary", "salary", { prefix: "₹", placeholder: "0" })}
                </FormSection>

                <FormSection icon={<FaLock />} title="Login & password" single>
                  {editingEmployee && (
                    <div>
                      <FieldLabel>Current password</FieldLabel>
                      <StoredPassword key={editingEmployee.id} employeeId={editingEmployee.id} />
                    </div>
                  )}
                  <div>
                    <FieldLabel>{editingEmployee ? "New password" : "Password"}</FieldLabel>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <div className="relative flex-1">
                        <input
                          type={showPassword ? "text" : "password"}
                          name="employee-new-password"
                          value={formData.password}
                          onChange={(event) => updateField("password", event.target.value)}
                          placeholder={editingEmployee ? "Leave blank to keep current password" : "At least 6 characters"}
                          autoComplete="new-password"
                          className={`input-field pr-11 ${formErrors.password ? errorInputClass : ""}`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((value) => !value)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          title={showPassword ? "Hide password" : "Show password"}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                        >
                          {showPassword ? <FaEyeSlash /> : <FaEye />}
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleGeneratePassword}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 sm:flex-none"
                        >
                          <FaKey className="text-slate-400" /> Generate
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyPassword}
                          disabled={!formData.password}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                        >
                          {copied ? <FaCheck className="text-emerald-500" /> : <FaCopy className="text-slate-400" />}
                          {copied ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </div>
                    <FieldError message={formErrors.password} />
                    <p className="mt-2 text-xs text-slate-500">
                      {editingEmployee
                        ? "Leave blank to keep the current password. To reset it, type or generate a new one and save."
                        : "Share this password with the employee so they can sign in. You can view it later from View or Edit."}
                    </p>
                  </div>
                </FormSection>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4">
                <button type="button" className="btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary disabled:cursor-not-allowed disabled:opacity-60">
                  {saving ? "Saving…" : editingEmployee ? "Save changes" : "Create employee"}
                </button>
              </div>
            </form>
          </div>
        )}

        {viewingEmployee && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-sm">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl sm:rounded-[1.5rem] bg-slate-900 p-4 sm:p-6 shadow-2xl border border-slate-800">
              <div className="flex items-center justify-between mb-4 sm:mb-6">
                <h2 className="text-xl sm:text-2xl font-semibold text-white">Employee Details</h2>
                <button type="button" className="text-slate-400 hover:text-white text-2xl" onClick={() => setViewingEmployee(null)}>&times;</button>
              </div>
              <div className="flex items-center gap-4 mb-6">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-sky-500 text-xl font-semibold text-white shadow-lg shadow-sky-500/20">
                  {viewingEmployee.first_name?.[0]}{viewingEmployee.last_name?.[0]}
                </div>
                <div>
                  <p className="text-xl font-semibold text-white">{viewingEmployee.first_name} {viewingEmployee.last_name}</p>
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold mt-1 ${viewingEmployee.is_active ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"}`}>
                    {viewingEmployee.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  ["Employee ID", viewingEmployee.employee_code || "N/A"],
                  ["Department", viewingEmployee.department || "N/A"],
                  ["Position", viewingEmployee.position || "N/A"],
                  ["Email", viewingEmployee.email || "N/A"],
                  ["Phone", viewingEmployee.phone || "N/A"],
                  ["Joining Date", viewingEmployee.joining_date ? new Date(viewingEmployee.joining_date).toLocaleDateString() : "N/A"],
                  ["End Date", viewingEmployee.end_date ? new Date(viewingEmployee.end_date).toLocaleDateString() : "N/A"],
                  ["Salary", viewingEmployee.salary ? `₹${Number(viewingEmployee.salary).toLocaleString()}` : "N/A"]
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-slate-800/80 p-4 ring-1 ring-white/5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">{label}</p>
                    <p className="text-sm font-medium text-slate-200">{value}</p>
                  </div>
                ))}
                <div className="rounded-xl bg-slate-800/80 p-4 ring-1 ring-white/5 md:col-span-2">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Password</p>
                  <StoredPassword key={viewingEmployee.id} employeeId={viewingEmployee.id} dark />
                </div>
              </div>
              <div className="flex justify-end mt-6">
                <button type="button" className="rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700 ring-1 ring-white/10 transition-all" onClick={() => setViewingEmployee(null)}>Close</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default Employees;
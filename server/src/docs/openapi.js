const id = { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[0-9a-fA-F]{24}$' } };
const date = { type: 'string', format: 'date' };
const objectId = { type: 'string', pattern: '^[0-9a-fA-F]{24}$' };
const pageParams = [
  { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
];
const success = {
  description: 'Successful response',
  content: {
    'application/json': {
      schema: {
        type: 'object',
        required: ['success', 'data'],
        properties: { success: { type: 'boolean', enum: [true] }, data: {} },
      },
    },
  },
};
const errors = {
  '400': { description: 'Invalid request' },
  '401': { description: 'Authentication required or password change required' },
  '403': { description: 'Insufficient role or access' },
  '404': { description: 'Resource not found' },
  '500': { description: 'Unexpected server error' },
};
const body = (schema) => ({
  required: true,
  content: { 'application/json': { schema } },
});
const object = (properties, required = []) => ({
  type: 'object',
  properties,
  ...(required.length ? { required } : {}),
});
const string = (extra = {}) => ({ type: 'string', ...extra });
const query = (name, schema, required = false) => ({
  name,
  in: 'query',
  required,
  schema,
});
const dayKey = object(
  { employeeId: objectId, workDate: date },
  ['employeeId', 'workDate'],
);
const operation = (summary, { tags, secured = true, parameters = [], requestBody, roles } = {}) => ({
  summary,
  tags: [tags],
  ...(roles ? { description: `Access: ${roles}.` } : {}),
  security: secured ? [{ bearerAuth: [] }] : [],
  ...(parameters.length ? { parameters } : {}),
  ...(requestBody ? { requestBody } : {}),
  responses: { '200': success, ...errors },
});

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'Timesheet Portal API',
    version: '1.0.0',
    description:
      'API routes for authentication, timesheets, administration and reporting. Successful responses use the { success, data } envelope; errors use { success, error }.',
  },
  servers: [{ url: '/api', description: 'Current server' }],
  tags: [
    { name: 'Health' },
    { name: 'Authentication' },
    { name: 'Dashboard' },
    { name: 'Employees' },
    { name: 'Projects and tasks' },
    { name: 'Holidays' },
    { name: 'Timesheets' },
    { name: 'Reports' },
    { name: 'Approvals' },
    { name: 'Audit logs' },
  ],
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': {
      get: {
        ...operation('Get API and database health', { tags: 'Health', secured: false }),
        responses: {
          '200': {
            description: 'Health status',
            content: {
              'application/json': {
                schema: object({
                  success: { type: 'boolean', enum: [true] },
                  data: object({
                    status: { type: 'string', enum: ['ok', 'degraded'] },
                    database: { type: 'string', enum: ['connected', 'disconnected'] },
                  }),
                }),
              },
            },
          },
        },
      },
    },
    '/auth/login': {
      post: operation('Log in', {
        tags: 'Authentication',
        secured: false,
        requestBody: body(object({ email: string({ format: 'email' }), password: string() }, ['email', 'password'])),
      }),
    },
    '/auth/me': { get: operation('Get the current user, including password-change-pending sessions', { tags: 'Authentication' }) },
    '/auth/change-password': {
      post: operation('Change the current user password', {
        tags: 'Authentication',
        requestBody: body(object({ currentPassword: string(), newPassword: string() }, ['currentPassword', 'newPassword'])),
      }),
    },
    '/dashboard': { get: operation('Get dashboard totals for the current user', { tags: 'Dashboard' }) },
    '/employees': {
      get: operation('List employees', {
        tags: 'Employees',
        roles: 'admin or manager',
        parameters: [
          query('search', string()),
          query('role', { type: 'string', enum: ['employee', 'manager', 'admin'] }),
          query('department', string()),
          query('isActive', { type: 'boolean' }),
          ...pageParams,
        ],
      }),
      post: operation('Create an employee', {
        tags: 'Employees',
        roles: 'admin',
        requestBody: body(object({
          employeeCode: string(),
          name: string(),
          email: string({ format: 'email' }),
          password: string(),
          role: { type: 'string', enum: ['employee', 'manager', 'admin'], default: 'employee' },
          designation: string(),
          department: string(),
          managerId: { ...objectId, nullable: true },
          joinDate: { ...date, nullable: true },
        }, ['employeeCode', 'name', 'email', 'password'])),
      }),
    },
    '/employees/{id}': {
      parameters: [id],
      get: operation('Get an employee (employees can only access their own record)', { tags: 'Employees' }),
      patch: operation('Update an employee', {
        tags: 'Employees',
        roles: 'admin',
        requestBody: body(object({
          employeeCode: string(),
          name: string(),
          email: string({ format: 'email' }),
          role: { type: 'string', enum: ['employee', 'manager', 'admin'] },
          designation: string(),
          department: string(),
          managerId: { ...objectId, nullable: true },
          joinDate: { ...date, nullable: true },
        })),
      }),
    },
    '/employees/{id}/status': {
      parameters: [id],
      patch: operation('Activate or deactivate an employee', {
        tags: 'Employees',
        roles: 'admin',
        requestBody: body(object({ isActive: { type: 'boolean' } }, ['isActive'])),
      }),
    },
    '/employees/{id}/reset-password': {
      parameters: [id],
      post: operation('Reset an employee password', { tags: 'Employees', roles: 'admin' }),
    },
    '/projects': {
      get: operation('List projects', {
        tags: 'Projects and tasks',
        parameters: [
          query('status', { type: 'string', enum: ['active', 'archived'] }),
          query('search', string()),
          query('mine', { type: 'boolean', description: 'Limit to projects the current user can log time against.' }),
          ...pageParams,
        ],
      }),
      post: operation('Create a project', {
        tags: 'Projects and tasks',
        roles: 'admin',
        requestBody: body(object({
          code: string(),
          name: string(),
          description: string(),
          status: { type: 'string', enum: ['active', 'archived'] },
          startDate: date,
          endDate: { ...date, nullable: true },
        }, ['code', 'name', 'startDate'])),
      }),
    },
    '/projects/{id}': {
      parameters: [id],
      get: operation('Get a project', { tags: 'Projects and tasks' }),
      patch: operation('Update a project', {
        tags: 'Projects and tasks',
        roles: 'admin',
        requestBody: body(object({
          code: string(),
          name: string(),
          description: string(),
          status: { type: 'string', enum: ['active', 'archived'] },
          startDate: date,
          endDate: { ...date, nullable: true },
        })),
      }),
    },
    '/projects/{id}/members': {
      parameters: [id],
      put: operation('Set project members', {
        tags: 'Projects and tasks',
        roles: 'admin',
        requestBody: body(object({ employeeIds: { type: 'array', maxItems: 1000, items: objectId } }, ['employeeIds'])),
      }),
    },
    '/projects/{projectId}/tasks': {
      parameters: [{ name: 'projectId', in: 'path', required: true, schema: objectId }],
      get: operation('List project tasks', { tags: 'Projects and tasks', parameters: [query('isActive', { type: 'boolean' })] }),
      post: operation('Create a project task', {
        tags: 'Projects and tasks',
        roles: 'admin',
        requestBody: body(object({ name: string(), description: string() }, ['name'])),
      }),
    },
    '/tasks/{id}': {
      parameters: [id],
      patch: operation('Update a task', {
        tags: 'Projects and tasks',
        roles: 'admin',
        requestBody: body(object({ name: string(), description: string(), isActive: { type: 'boolean' } })),
      }),
    },
    '/holidays': {
      get: operation('List holidays for a year', { tags: 'Holidays', parameters: [query('year', { type: 'integer', minimum: 2000, maximum: 2100 }, true)] }),
      post: operation('Create a holiday', {
        tags: 'Holidays',
        roles: 'admin',
        requestBody: body(object({ date, name: string() }, ['date', 'name'])),
      }),
    },
    '/holidays/{id}': {
      parameters: [id],
      delete: operation('Delete a holiday', { tags: 'Holidays', roles: 'admin' }),
    },
    '/timesheets/day': {
      get: operation('Get the current user timesheet for a date', { tags: 'Timesheets', parameters: [query('date', date, true)] }),
    },
    '/timesheets/week': {
      get: operation('Get the current user timesheets for a week', { tags: 'Timesheets', parameters: [query('start', date, true)] }),
    },
    '/timesheets/entries': {
      post: operation('Create a timesheet entry', {
        tags: 'Timesheets',
        requestBody: body(object({
          workDate: date,
          projectId: objectId,
          taskId: objectId,
          minutes: { type: 'integer', minimum: 15, maximum: 600, multipleOf: 15 },
          note: string({ maxLength: 500 }),
        }, ['workDate', 'projectId', 'taskId', 'minutes'])),
      }),
    },
    '/timesheets/entries/{id}': {
      parameters: [id],
      patch: operation('Update a timesheet entry', {
        tags: 'Timesheets',
        requestBody: body(object({
          minutes: { type: 'integer', minimum: 15, maximum: 600, multipleOf: 15 },
          note: string({ maxLength: 500 }),
        })),
      }),
      delete: operation('Delete a timesheet entry', { tags: 'Timesheets' }),
    },
    '/timesheets/days/{date}/submit': {
      parameters: [{ name: 'date', in: 'path', required: true, schema: date }],
      post: operation('Submit a timesheet day for review', { tags: 'Timesheets' }),
    },
    '/timesheets/days/{date}/recall': {
      parameters: [{ name: 'date', in: 'path', required: true, schema: date }],
      post: operation('Recall a submitted timesheet day', { tags: 'Timesheets' }),
    },
    '/timesheets/days/{date}/copy-previous': {
      parameters: [{ name: 'date', in: 'path', required: true, schema: date }],
      post: operation('Copy entries from the previous working day', { tags: 'Timesheets' }),
    },
    '/reports/me/summary': {
      get: operation('Get the current user summary report', { tags: 'Reports', parameters: reportRangeParams(true) }),
    },
    '/reports/monthly': {
      get: operation('Get the monthly report', {
        tags: 'Reports',
        roles: 'manager or admin',
        parameters: [
          query('month', string({ pattern: '^\\d{4}-\\d{2}$' }), true),
          query('employeeId', objectId),
          query('projectId', objectId),
          query('department', string()),
          query('status', string({ description: 'Comma-separated day statuses.' })),
          query('format', { type: 'string', enum: ['json', 'csv'], default: 'json' }),
        ],
      }),
    },
    '/reports/employees': { get: operation('Get employee totals', { tags: 'Reports', roles: 'manager or admin', parameters: reportRangeParams() }) },
    '/reports/projects': { get: operation('Get project totals', { tags: 'Reports', roles: 'manager or admin', parameters: reportRangeParams() }) },
    '/reports/compliance': { get: operation('Get compliance report', { tags: 'Reports', roles: 'manager or admin', parameters: reportRangeParams() }) },
    '/approvals': {
      get: operation('List days awaiting review', {
        tags: 'Approvals',
        roles: 'manager or admin',
        parameters: [
          query('status', string({ description: 'Day status; defaults to submitted.' })),
          query('employeeId', objectId),
          query('from', date),
          query('to', date),
          ...pageParams,
        ],
      }),
    },
    '/approvals/day': {
      get: operation('Get a day for review', {
        tags: 'Approvals',
        roles: 'manager or admin',
        parameters: [query('employeeId', objectId, true), query('date', date, true)],
      }),
    },
    '/approvals/approve': {
      post: operation('Approve a timesheet day', { tags: 'Approvals', roles: 'manager or admin', requestBody: body(dayKey) }),
    },
    '/approvals/bulk-approve': {
      post: operation('Approve multiple timesheet days', {
        tags: 'Approvals',
        roles: 'manager or admin',
        requestBody: body(object({ items: { type: 'array', minItems: 1, maxItems: 100, items: dayKey } }, ['items'])),
      }),
    },
    '/approvals/reject': {
      post: operation('Reject a timesheet day', {
        tags: 'Approvals',
        roles: 'manager or admin',
        requestBody: body(object({ employeeId: objectId, workDate: date, comment: string({ minLength: 5, maxLength: 500 }) }, ['employeeId', 'workDate', 'comment'])),
      }),
    },
    '/approvals/reopen': {
      post: operation('Reopen an approved timesheet day', {
        tags: 'Approvals',
        roles: 'admin',
        requestBody: body(object({ employeeId: objectId, workDate: date, reason: string({ minLength: 5, maxLength: 500 }) }, ['employeeId', 'workDate', 'reason'])),
      }),
    },
    '/audit-logs': {
      get: operation('List audit log records', {
        tags: 'Audit logs',
        roles: 'admin',
        parameters: [
          query('entityType', string()),
          query('actorId', objectId),
          query('action', string()),
          query('from', date),
          query('to', date),
          ...pageParams,
        ],
      }),
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
};

function reportRangeParams(includeStatus = false) {
  return [
    query('from', date, true),
    query('to', date, true),
    ...(includeStatus ? [query('status', string({ description: 'Comma-separated day statuses.' }))] : []),
    query('format', { type: 'string', enum: ['json', 'csv'], default: 'json' }),
  ];
}


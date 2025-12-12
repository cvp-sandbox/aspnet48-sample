// Admin handlers
export { handler as listUsersHandler } from './admin/listUsers';
export { handler as getUserHandler } from './admin/getUser';
export { handler as addRoleHandler } from './admin/addRole';
export { handler as removeRoleHandler } from './admin/removeRole';

// Event handlers
export { handler as listEventsHandler } from './events/list';
export { handler as getEventHandler } from './events/get';
export { handler as createEventHandler } from './events/create';
export { handler as updateEventHandler } from './events/update';
export { handler as deleteEventHandler } from './events/delete';
export { handler as myEventsHandler } from './events/myEvents';

// Registration handlers
export * as registerHandler from './registrations/register';
export * as cancelRegistrationHandler from './registrations/cancel';
export * as listRegistrationsHandler from './registrations/list';
export * as eventRegistrationsHandler from './registrations/eventRegistrations';

// Cognito triggers
export { handler as postConfirmationHandler } from './triggers/postConfirmation';
export { handler as preTokenGenerationHandler } from './triggers/preTokenGeneration';

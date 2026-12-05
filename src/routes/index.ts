import { Router } from 'express';
import healthRoute from '../modules/health/health.route';
import authRoute from '../modules/auth/route';
import permissionRoute from '../modules/permissions/route';
import roleRoute from '../modules/roles/route';
import projectStatusRoute from '../modules/project-status/route';
import projectTypeRoute from '../modules/project-types/route';
import taskStatusRoute from '../modules/task-status/route';
import taskTypeRoute from '../modules/task-types/route';
import workspaceRoute from '../modules/workspaces/route';
import workspaceMemberRoute from '../modules/workspace-members/route';
import projectRoute, { projectActionRoute } from '../modules/projects/route';
import milestoneRoute from '../modules/milestones/route';
import userRoute from '../modules/user/route';
import positionRoute from '../modules/positions/route';
import documentPreviewRoute from '../modules/document-preview/route';
import taskRouter from '../modules/tasks/route';
import taskAttachmentsRoute from '../modules/task-attachments/route';
import projectAttachmentsRoute from '../modules/project-attachments/route';
import projectMembersRoute from '../modules/project-members/route';

const router = Router();

/** Health Route */
router.use('/health', healthRoute);
router.use('/auth', authRoute);
router.use('/permission', permissionRoute);
router.use('/role', roleRoute);
router.use('/project-status', projectStatusRoute);
router.use('/project-types', projectTypeRoute);
router.use('/task-status', taskStatusRoute);
router.use('/task-type', taskTypeRoute);
router.use('/workspace', workspaceRoute);
router.use('/workspace-members', workspaceMemberRoute);
router.use('/projects', projectRoute);
router.use('/project', projectActionRoute);
router.use('/milestone', milestoneRoute);
router.use('/user', userRoute);
router.use('/position', positionRoute);
router.use('/document-preview', documentPreviewRoute);
router.use('/tasks', taskRouter);
router.use('/task-attachments', taskAttachmentsRoute);
router.use('/project-attachments', projectAttachmentsRoute);
router.use('/project-members', projectMembersRoute);

export default router;

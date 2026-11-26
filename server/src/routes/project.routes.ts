import { Router } from 'express';
import { protect } from '../middlewares/auth.middleware';
import {
  createProject,
  createProjectComment,
  createSharedProjectComment,
  disableProjectSharing,
  deleteProject,
  enableProjectSharing,
  getSharedProjectComments,
  getProjectById,
  getProjectComments,
  getProjects,
  getSharedProject,
  updateProject,
  updateSharedProject,
} from '../controllers/project.controller';

const router = Router();

router.get('/shared/:token', getSharedProject);
router.put('/shared/:token', updateSharedProject);
router.get('/shared/:token/comments', getSharedProjectComments);
router.post('/shared/:token/comments', createSharedProjectComment);

// Все маршруты защищены авторизацией
router.use(protect);

router.get('/', getProjects);
router.post('/', createProject);
router.post('/:id/share', enableProjectSharing);
router.delete('/:id/share', disableProjectSharing);
router.get('/:id/comments', getProjectComments);
router.post('/:id/comments', createProjectComment);
router.get('/:id', getProjectById);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

export default router;

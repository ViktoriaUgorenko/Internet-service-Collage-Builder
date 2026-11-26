import { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'crypto';
import { AuthRequest } from '../middlewares/auth.middleware';

const prisma = new PrismaClient();

// GET /api/projects
export const getProjects = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    // TODO: добавить limit/offset пагинацию при росте данных, чтобы легко масштабировать позже
    const projects = await prisma.project.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        canvasData: true,
        thumbnailUrl: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// GET /api/projects/:id
export const getProjectById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const project = await prisma.project.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        canvasData: true,
        thumbnailUrl: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (project.userId !== userId) {
      return res.status(403).json({ message: 'Forbidden: You do not own this project' });
    }

    res.json(project);
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// POST /api/projects
export const createProject = async (req: AuthRequest, res: Response) => {
  try {
    const { title, width, height } = req.body;
    const userId = req.user?.id;

    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const newProject = await prisma.project.create({
      data: {
        title: title || 'Новый проект',
        userId,
        canvasData: { width: width || 1080, height: height || 1080, objects: [] },
      },
      select: {
        id: true,
        title: true,
        canvasData: true,
        thumbnailUrl: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.status(201).json(newProject);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// PUT /api/projects/:id
export const updateProject = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, canvasData, thumbnailUrl } = req.body;
    const userId = req.user?.id;

    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    // Проверяем принадлежность проекта
    const existingProject = await prisma.project.findUnique({ where: { id } });
    if (!existingProject) {
      return res.status(404).json({ message: 'Project not found' });
    }
    if (existingProject.userId !== userId) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const updatedData: any = {};
    if (title !== undefined) updatedData.title = title;
    if (canvasData !== undefined) updatedData.canvasData = canvasData;
    if (thumbnailUrl !== undefined) updatedData.thumbnailUrl = thumbnailUrl;

    const updatedProject = await prisma.project.update({
      where: { id },
      data: updatedData,
      select: {
        id: true,
        title: true,
        canvasData: true,
        thumbnailUrl: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.json(updatedProject);
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// GET /api/projects/shared/:token
export const getSharedProject = async (req: AuthRequest, res: Response) => {
  try {
    const project = await prisma.project.findFirst({
      where: { shareToken: req.params.token },
      select: {
        id: true,
        title: true,
        canvasData: true,
        thumbnailUrl: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!project) return res.status(404).json({ message: 'Ссылка недействительна или отключена' });
    res.json(project);
  } catch (error) {
    console.error('Error fetching shared project:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// PUT /api/projects/shared/:token
export const updateSharedProject = async (req: AuthRequest, res: Response) => {
  try {
    const { canvasData, thumbnailUrl } = req.body;
    if (!canvasData || typeof canvasData !== 'object' || Array.isArray(canvasData)) {
      return res.status(400).json({ message: 'Некорректные данные холста' });
    }

    const updated = await prisma.project.updateMany({
      where: { shareToken: req.params.token },
      data: {
        canvasData,
        ...(typeof thumbnailUrl === 'string' ? { thumbnailUrl } : {}),
      },
    });

    if (updated.count === 0) return res.status(404).json({ message: 'Ссылка недействительна или отключена' });

    const project = await prisma.project.findFirst({
      where: { shareToken: req.params.token },
      select: { id: true, updatedAt: true },
    });
    if (!project) return res.status(404).json({ message: 'Ссылка недействительна или отключена' });
    res.json(project);
  } catch (error) {
    console.error('Error updating shared project:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// GET /api/projects/shared/:token/comments
export const getSharedProjectComments = async (req: AuthRequest, res: Response) => {
  try {
    const project = await prisma.project.findFirst({
      where: { shareToken: req.params.token },
      select: { id: true },
    });
    if (!project) return res.status(404).json({ message: 'Ссылка недействительна или отключена' });

    const comments = await prisma.projectComment.findMany({
      where: { projectId: project.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: { id: true, authorName: true, content: true, createdAt: true },
    });
    res.json(comments.reverse());
  } catch (error) {
    console.error('Error fetching project comments:', error);
    res.status(500).json({ message: 'Не удалось загрузить комментарии' });
  }
};

// POST /api/projects/shared/:token/comments
export const createSharedProjectComment = async (req: AuthRequest, res: Response) => {
  try {
    const authorName = typeof req.body.authorName === 'string' ? req.body.authorName.trim() : '';
    const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';

    if (!content || content.length > 1000) {
      return res.status(400).json({ message: 'Комментарий должен содержать от 1 до 1000 символов' });
    }
    if (authorName.length > 50) {
      return res.status(400).json({ message: 'Имя не должно превышать 50 символов' });
    }

    const project = await prisma.project.findFirst({
      where: { shareToken: req.params.token },
      select: { id: true },
    });
    if (!project) return res.status(404).json({ message: 'Ссылка недействительна или отключена' });

    const comment = await prisma.projectComment.create({
      data: {
        projectId: project.id,
        authorName: authorName || 'Гость',
        content,
      },
      select: { id: true, authorName: true, content: true, createdAt: true },
    });
    res.status(201).json(comment);
  } catch (error) {
    console.error('Error creating project comment:', error);
    res.status(500).json({ message: 'Не удалось отправить комментарий' });
  }
};

// GET /api/projects/:id/comments
export const getProjectComments = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const project = await prisma.project.findFirst({
      where: { id: req.params.id, userId },
      select: { id: true },
    });
    if (!project) return res.status(404).json({ message: 'Проект не найден' });

    const comments = await prisma.projectComment.findMany({
      where: { projectId: project.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: { id: true, authorName: true, content: true, createdAt: true },
    });
    res.json(comments.reverse());
  } catch (error) {
    console.error('Error fetching project comments:', error);
    res.status(500).json({ message: 'Не удалось загрузить комментарии' });
  }
};

// POST /api/projects/:id/comments
export const createProjectComment = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const authorName = typeof req.body.authorName === 'string' ? req.body.authorName.trim() : '';
    const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
    if (!content || content.length > 1000) {
      return res.status(400).json({ message: 'Комментарий должен содержать от 1 до 1000 символов' });
    }
    if (authorName.length > 50) {
      return res.status(400).json({ message: 'Имя не должно превышать 50 символов' });
    }

    const project = await prisma.project.findFirst({
      where: { id: req.params.id, userId },
      select: { id: true },
    });
    if (!project) return res.status(404).json({ message: 'Проект не найден' });

    const comment = await prisma.projectComment.create({
      data: {
        projectId: project.id,
        authorName: authorName || 'Владелец',
        content,
      },
      select: { id: true, authorName: true, content: true, createdAt: true },
    });
    res.status(201).json(comment);
  } catch (error) {
    console.error('Error creating project comment:', error);
    res.status(500).json({ message: 'Не удалось отправить комментарий' });
  }
};

// POST /api/projects/:id/share
export const enableProjectSharing = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const project = await prisma.project.findFirst({ where: { id: req.params.id, userId } });
    if (!project) return res.status(404).json({ message: 'Проект не найден' });

    const shareToken = project.shareToken || randomBytes(32).toString('hex');
    if (!project.shareToken) {
      await prisma.project.update({
        where: { id: project.id },
        data: { shareToken },
      });
    }

    res.json({ shareToken });
  } catch (error) {
    console.error('Error enabling project sharing:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// DELETE /api/projects/:id/share
export const disableProjectSharing = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const project = await prisma.project.findFirst({ where: { id: req.params.id, userId } });
    if (!project) return res.status(404).json({ message: 'Проект не найден' });

    await prisma.project.update({ where: { id: project.id }, data: { shareToken: null } });
    res.status(204).send();
  } catch (error) {
    console.error('Error disabling project sharing:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// DELETE /api/projects/:id
export const deleteProject = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    // Проверяем принадлежность
    const existingProject = await prisma.project.findUnique({ where: { id } });
    if (!existingProject) {
      return res.status(404).json({ message: 'Project not found' });
    }
    if (existingProject.userId !== userId) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await prisma.project.delete({ where: { id } });

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

import { Request, Response, NextFunction } from 'express';
import { AppError } from '../middlewares/errorMiddleware';
import { environmentService } from '../services/environmentService';
import { environmentCrossingService } from '../services/environmentCrossingService';
import { environmentRefreshService } from '../services/environmentRefreshService';
import { environmentAskService } from '../services/environmentAskService';

const MAX_PERGUNTA = 500;

export const environmentController = {
  async summary(_req: Request, res: Response, next: NextFunction) {
    try {
      const result = await environmentService.summary();

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  async crossing(_req: Request, res: Response, next: NextFunction) {
    try {
      const result = await environmentCrossingService.crossing();

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  async refresh(_req: Request, res: Response, next: NextFunction) {
    try {
      const result = await environmentRefreshService.refresh();

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  async ask(req: Request, res: Response, next: NextFunction) {
    try {
      const { pergunta } = req.body ?? {};

      if (typeof pergunta !== 'string' || !pergunta.trim()) {
        throw new AppError(400, 'Escreva uma pergunta.');
      }
      if (pergunta.length > MAX_PERGUNTA) {
        throw new AppError(400, `A pergunta deve ter no máximo ${MAX_PERGUNTA} caracteres.`);
      }

      const result = await environmentAskService.ask(pergunta.trim());

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
};

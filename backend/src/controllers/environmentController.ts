import { Request, Response, NextFunction } from 'express';
import { environmentService } from '../services/environmentService';

// Dados ambientais (clima e qualidade do ar da RMR) lidos do banco do pipeline de dados, em cache curto.

export const environmentController = {
  async summary(_req: Request, res: Response, next: NextFunction) {
    try {
      const result = await environmentService.summary();

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
};

import { Module, OnModuleInit } from '@nestjs/common';
import { mkdirSync } from 'node:fs';
import { UploadsController } from './uploads.controller.js';

@Module({
  controllers: [UploadsController],
})
export class UploadsModule implements OnModuleInit {
  onModuleInit(): void {
    mkdirSync('./uploads', { recursive: true });
  }
}

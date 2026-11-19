import { Entity, PrimaryGeneratedColumn, Column, ManyToMany, Index } from 'typeorm';
import { AuditBaseEntity } from './base.entity';
import {Role} from './role.entity'
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';

@Entity({name: SCHEMA_NAMES.USER})
@Index(['email'])
@Index(['nip'])
export class User extends AuditBaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 150, nullable: false })
  name!: string;

  @Column({ type: 'varchar', length: 150, unique: true, nullable: false })
  email!: string;

  @Column({ type: 'varchar', length: 50, unique: true, nullable: false })
  nip!: string | null;

  @Column({ name: 'password', type: 'text', nullable: false })
  password!: string;

  @Column({ type: 'varchar', length: 150, nullable: true, default: null })
  phone_number!: string | null;

  @Column({ name: 'avatar_url', type: 'text', nullable: true })
  avatar_url!: string | null;

  @Column({ name: 'is_email_verified', type: 'boolean', default: true })
  is_email_verified!: boolean;

  @Column({ name: 'email_verification_token', type: 'varchar', length: 64, nullable: true })
  email_verification_token!: string | null;

  @Column({ name: 'email_verification_expires_at', type: 'timestamp with time zone', nullable: true })
  email_verification_expires_at!: Date | null;

  @Column({ name: 'password_reset_token', type: 'text', nullable: true })
  password_reset_token!: string | null;

  @Column({ name: 'password_reset_expires_at', type: 'timestamp with time zone', nullable: true })
  password_reset_expires_at!: Date | null;

  @Column({ name: 'refresh_token',type: 'text', nullable: true })
  refresh_token!: string | null;

  @Column({ name: 'refresh_token_expires_at', type: 'timestamp with time zone', nullable: true })
  refresh_token_expires_at!: Date | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  is_active!: boolean;

  @Column({ name: 'last_login_at', type: 'timestamp with time zone', nullable: true })
  last_login_at!: Date | null;

  @ManyToMany(() => Role, (role) => role.users)
  roles!: Role[];
}

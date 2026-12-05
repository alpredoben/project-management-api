import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    Index,
    Relation,
} from 'typeorm';
import { AuditBaseEntity } from './base.entity';
import { User } from './user.entity';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';

@Entity({ name: SCHEMA_NAMES.NOTIFICATIONS })
export class Notification extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'user_id', type: 'uuid', nullable: true })
    user_id!: string | null;

    @Column({ type: 'varchar', length: 150 })
    title!: string;

    @Column({ type: 'text' })
    message!: string;

    @Column({ type: 'varchar', length: 50 })
    type!: string;

    // ID entitas terkait (mis. task) agar notifikasi bisa di-deep-link
    @Column({ name: 'reference_id', type: 'uuid', nullable: true })
    reference_id!: string | null;

    @Column({ type: 'boolean', default: false, nullable: true })
    is_read!: boolean;

    @Column({ type: 'timestamp with time zone', nullable: true })
    read_at!: Date | null;

    @ManyToOne(() => User, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user!: Relation<User> | null;
}

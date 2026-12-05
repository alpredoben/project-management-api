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
import { TaskComment } from './task_comments.entity';

@Entity({ name: SCHEMA_NAMES.COMMENT_LIKES })
export class CommentLike extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Index('idx_comment_likes_comment_id')
    @Column({ name: 'comment_id', type: 'uuid', nullable: true })
    comment_id!: string | null;

    @Column({ name: 'user_id', type: 'uuid', nullable: true })
    user_id!: string | null;

    @ManyToOne(() => TaskComment, (c) => c.likes, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'comment_id' })
    comment!: Relation<TaskComment> | null;

    @ManyToOne(() => User, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user!: Relation<User> | null;
}

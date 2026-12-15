import { EntityManager, IsNull } from 'typeorm';
import { Role } from '../entities/role.entity';
import { createSlug } from '../../shared/utils/helper';
import { User } from '../entities/user.entity';
import { Permission } from '../entities/permission.entity';
import { PasswordUtil } from '../../shared/utils/password.util';

const dataUser = [
    {
        name: 'Super Administrator',
        email: 'superadmin@system.com',
        password: 'password123',
        is_active: true,
        is_email_verified: true,
        role_name: 'Super Admin',
    },
    {
        name: 'Ruben Alpredo Tampubolon',
        email: 'ruben@plnservices.co.id',
        password: 'password',
        is_active: true,
        is_email_verified: true,
        role_name: 'Member',
    },
    {
        name: 'John Cena',
        email: 'john@plnservices.co.id',
        password: 'password',
        is_active: true,
        is_email_verified: true,
        role_name: 'Member',
    },
    {
        name: 'Alexa',
        email: 'alexa@plnservices.co.id',
        password: 'password',
        is_active: true,
        is_email_verified: true,
        role_name: 'Member',
    },
];

const roleDefinitions: Record<string, string> = {
    'Super Admin': 'Administrator utama dengan akses penuh ke seluruh sistem',
    Owner: 'Pemilik workspace/sistem dengan akses pengelolaan penuh',
    Member: 'Anggota tim dengan akses operasional sesuai izin',
};

const permissionsList = [
    {
        module: 'Account',
        attributes: ['created', 'updated', 'deleted', 'viewed'],
    },
    {
        module: 'Permission',
        attributes: ['created', 'updated', 'deleted', 'viewed'],
    },
    {
        module: 'Role',
        attributes: ['created', 'updated', 'deleted', 'viewed'],
    },
    {
        module: 'User',
        attributes: ['created', 'updated', 'deleted', 'viewed', 'assigned', 'exported', 'reported'],
    },
    {
        module: 'Milestone',
        attributes: ['created', 'updated', 'deleted', 'viewed'],
    },
    {
        module: 'Workspace',
        attributes: [
            'created',
            'updated',
            'deleted',
            'viewed',
            'exported',
            'assigned',
            'unassigned',
            'reported',
        ],
    },
    {
        module: 'Project',
        attributes: [
            'created',
            'updated',
            'deleted',
            'viewed',
            'exported',
            'assigned',
            'unassigned',
            'reported',
        ],
    },
    {
        module: 'Task',
        attributes: [
            'created',
            'updated',
            'deleted',
            'viewed',
            'exported',
            'assigned',
            'unassigned',
            'reported',
        ],
    },
    {
        module: 'Report',
        attributes: ['viewed', 'exported', 'reported'],
    },
    {
        module: 'Dashboard',
        attributes: ['viewed', 'exported', 'reported'],
    },
];

export class UserSeeder {
    public async seed(manager: EntityManager): Promise<void> {
        const repoUser = manager.getRepository(User);
        const repoPermission = manager.getRepository(Permission);
        const repoRole = manager.getRepository(Role);
        const createdPermissions: Permission[] = [];

        // 1. Seed permissions
        for (const item of permissionsList) {
            const moduleName = item.module.toLowerCase();

            for (const action of item.attributes) {
                const actionName = action.toLowerCase();
                const permissionName = `${actionName}:${moduleName}`;

                let permission = await repoPermission.findOne({
                    where: { name: permissionName },
                });

                if (!permission) {
                    permission = repoPermission.create({
                        name: permissionName,
                        module: moduleName,
                        description: `Permission to ${actionName} in ${moduleName}`,
                    });
                    permission = await repoPermission.save(permission);
                }

                createdPermissions.push(permission);
            }
        }

        // 2. Seed roles (termasuk Super Admin, Owner, Member)
        const roleMap = new Map<string, Role>();

        for (const [roleName, description] of Object.entries(roleDefinitions)) {
            let role = await repoRole.findOne({
                where: { name: roleName, deleted_at: IsNull() },
                relations: ['permissions'],
            });

            if (!role) {
                role = repoRole.create({
                    name: roleName,
                    slug: createSlug(roleName),
                    description,
                    permissions: roleName === 'Super Admin' ? createdPermissions : [],
                });
            } else if (roleName === 'Super Admin') {
                role.permissions = createdPermissions;
            }

            role = await repoRole.save(role);
            roleMap.set(roleName, role);
        }

        console.log('✅ Roles berhasil disiapkan:', Array.from(roleMap.keys()).join(', '));

        // 3. Seed users & assign role di dalam transaction `manager`
        for (const userAccount of dataUser) {
            const targetRole = roleMap.get(userAccount.role_name);
            if (!targetRole) {
                console.warn(
                    `⚠️ Role "${userAccount.role_name}" tidak ditemukan, lewati user ${userAccount.email}`,
                );
                continue;
            }

            const hashedPassword = await PasswordUtil.hashPassword(userAccount.password);

            let user = await repoUser.findOne({
                where: { email: userAccount.email, deleted_at: IsNull() },
            });

            if (!user) {
                user = repoUser.create({
                    name: userAccount.name,
                    email: userAccount.email,
                    password: hashedPassword,
                    is_active: userAccount.is_active,
                    is_email_verified: userAccount.is_email_verified,
                } as Partial<User>);
            } else {
                user.name = userAccount.name;
                user.password = hashedPassword;
                user.is_active = userAccount.is_active;
                user.is_email_verified = userAccount.is_email_verified;
            }

            const savedUser = await repoUser.save(user);

            // Gunakan `manager` (bukan `OpenDataSource`) agar berada dalam transaksi yang sama
            await manager
                .createQueryBuilder()
                .insert()
                .into('user_roles')
                .values({
                    user_id: savedUser.id,
                    role_id: targetRole.id,
                })
                .orIgnore()
                .execute();

            console.log(`✅ User ${savedUser.id} (${savedUser.email}) -> Role ${targetRole.name}`);
        }

        console.log('🎉 Seeding selesai dengan sukses!');
    }
}

export const userSeeder = new UserSeeder();

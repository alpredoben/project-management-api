
import { EntityManager } from "typeorm";
import { Role } from "../entities/role.entity";
import { createSlug } from "../../shared/utils/helper";
import { User } from "../entities/user.entity";
import { Permission } from "../entities/permission.entity";
import { PasswordUtil } from "../../shared/utils/password.util";

const userAccount = {
  name: "Super Administrator",
  email: "superadmin@system.com",
  password: "password123",
  is_active: true,
  is_email_verified: true,
  role_name: "Super Admin",
};

const permissionsList = [
  {
    "module": "Account",
    "attributes": [
      "created",
      "updated",
      "deleted",
      "viewed",
    ]
  },
  {
    "module": "Permission",
    "attributes": [
      "created",
      "updated",
      "deleted",
      "viewed",
    ]
  },
  {
    "module": "Role",
    "attributes": [
      "created",
      "updated",
      "deleted",
      "viewed",
    ]
  },
  {
    "module": "User",
    "attributes": [
      "created",
      "updated",
      "deleted",
      "viewed",
      "assigned",
      "exported",
      "reported",
    ]
  },
  {
    "module": "Milestone",
    "attributes": [
      "created",
      "updated",
      "deleted",
      "viewed",
    ]
  },
  {
    "module": "Workspace",
    "attributes": [
      "created",
      "updated",
      "deleted",
      "viewed",
      "exported",
      "assigned",
      "unassigned",
      "reported",
    ]
  },
  {
    "module": "Project",
    "attributes": [
      "created",
      "updated",
      "deleted",
      "viewed",
      "exported",
      "assigned",
      "unassigned",
      "reported",
    ]
  },
  {
    "module": "Task",
    "attributes": [
      "created",
      "updated",
      "deleted",
      "viewed",
      "exported",
      "assigned",
      "unassigned",
      "reported",
    ]
  },
  {
    "module": "Report",
    "attributes": [
      "viewed",
      "exported",
      "reported",
    ]
  },
  {
    "module": "Dashboard",
    "attributes": [
      "viewed",
      "exported",
      "reported",
    ]
  },
]


export class UserSeeder {
  public async seed(manager: EntityManager): Promise<void> {
    const repoUser = manager.getRepository(User);
    const repoPermission = manager.getRepository(Permission);
    const repoRole = manager.getRepository(Role);
    const createdPermissions: Permission[] = [];

    for (const item of permissionsList) {
      const moduleName = item.module.toLowerCase();
      
      if(item.attributes.length > 0) {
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
            await repoPermission.save(permission);
          }
          createdPermissions.push(permission);
        }
      }
    }

    console.log("📌 Menyiapkan role Super Admin...");
    let superAdminRole = await repoRole.findOne({
      where: { name: userAccount.role_name },
      relations: ["permissions"],
    });

    if (!superAdminRole) {
      const roleName: string = "Super Admin";
      superAdminRole = repoRole.create({
        name: roleName,
        slug: createSlug(roleName),
        description: "Administrator utama dengan akses penuh ke seluruh sistem",
        permissions: createdPermissions, // Berikan semua permissions
      });
    } else {
      superAdminRole.permissions = createdPermissions;
    }

    await repoRole.save(superAdminRole);
    console.log(
      "✅ Role Super Admin berhasil disimpan dengan seluruh permissions.",
    );

    console.log("📌 Menyiapkan akun pengguna Super Admin...");
    let superAdminUser = await repoUser.findOne({
      where: { email: userAccount.email },
      relations: ["roles"],
    });

    const hashedPassword = await PasswordUtil.hashPassword(
      userAccount.password,
    );

    if (!superAdminUser) {
      superAdminUser = repoUser.create({
        name: userAccount.name,
        email: userAccount.email,
        password: hashedPassword,
        passwordHash: hashedPassword,
        is_active: userAccount.is_active,
        is_email_verified: userAccount.is_email_verified,
        roles: [superAdminRole],
      } as Partial<User>);
    } else {
      superAdminUser.password = hashedPassword;
      superAdminUser.is_active = userAccount.is_active;
      superAdminUser.roles = [superAdminRole];
    }

    await repoUser.save(superAdminUser);
    console.log(`✅ Akun Super Admin berhasil dibuat/diperbarui!`);
    console.log(`   📧 Email    : ${userAccount.email}`);
    console.log(`   🔑 Password : ${hashedPassword}`);
    console.log("🎉 Seeding selesai dengan sukses!");
  }
}

export const userSeeder = new UserSeeder();

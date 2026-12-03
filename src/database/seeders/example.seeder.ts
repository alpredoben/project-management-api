
import { EntityManager, ILike, IsNull, Repository } from "typeorm";
import { Position } from "../entities/position.entity";
import { Workspace } from "../entities/workspace.entity";
import { Milestone } from "../entities/milestone.entity";
import { Project } from "../entities/project.entity";
import { Task } from "../entities/task.entity";
import { User } from "../entities/user.entity";
import { TaskType } from "../entities/task_type.entity";
import { TaskStatus } from "../entities/task_status.entity";
import { createSlug, generateKeyCode } from "../../shared/utils/helper";
import { ProjectType } from "../entities/project_type.entity";
import { ProjectStatus } from "../entities/project_status.entity";

const workspaceRecord = [
  {
    "name": "Digital Product Transformation",
    "projects": [
      {
        "name": "Project Management Teams IT",
        "description": "Web application for manage, monitoring and handling project application as digital documentation timeline progress",
        "project_type": "Company",
        "project_status": "Planned",
        "start_date": "2026-11-26",
        "end_date": "2027-03-26",
        "milestones": [
          {
            "title": "Authentication & RBAC",
            "description": `<div class="system-modules" style="font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; color: #1f2937; max-width: 600px;"><section style="margin-bottom: 1.5rem;"><h2 style="font-size: 1.25rem; font-weight: 700; color: #111827; border-bottom: 2px solid #e5e7eb; padding-bottom: 0.4rem; margin-bottom: 0.75rem;">Authentication</h2><ol style="padding-left: 1.5rem; margin: 0;"><li style="margin-bottom: 0.35rem;"><strong>Login</strong> Page &amp; Service</li><li style="margin-bottom: 0.35rem;"><strong>Registration</strong> Page &amp; Service</li><li style="margin-bottom: 0.35rem;"><strong>Forgot Password</strong> Page &amp; Service</li><li style="margin-bottom: 0.35rem;"><strong>Reset Password</strong> Page &amp; Service</li><li style="margin-bottom: 0.35rem;"><strong>Account Profile</strong> Page &amp; Service</li></ol></section><section><h2 style="font-size: 1.25rem; font-weight: 700; color: #111827; border-bottom: 2px solid #e5e7eb; padding-bottom: 0.4rem; margin-bottom: 0.75rem;">RBAC <span style="font-weight: 400; color: #6b7280; font-size: 1rem;">(Role-Based Access Control)</span></h2><ol style="padding-left: 1.5rem; margin: 0;"><li style="margin-bottom: 0.35rem;"><strong>User</strong> Feature Menu</li><li style="margin-bottom: 0.35rem;"><strong>Role</strong> Feature Menu</li><li style="margin-bottom: 0.35rem;"><strong>Permission</strong> Feature Menu</li><li style="margin-bottom: 0.35rem;"><strong>Assign Role Permission</strong> Feature Menu</li><li style="margin-bottom: 0.35rem;"><strong>Assign Role to User</strong> Feature Menu</li></ol></section></div>`,
            "status": "open",
            "tasks": [
              {
                "title": "Login Feature",
                "description": "Create Login Page & API Service",
                "priority": "medium",
                "estimated_hours": 4,
                "start_date": "2026-11-27",
                "end_date": "2026-11-27",
                "mom_number": "DR001",
                "mom_date": "2026-11-26",
                "task_status": "Backlog",
                "task_type": "Feature"
              },
              {
                "title": "Registration Feature",
                "description": "Create Login Page & API Service",
                "priority": "medium",
                "estimated_hours": 4,
                "start_date": "2026-11-27",
                "end_date": "2026-11-27",
                "mom_number": "DR001",
                "mom_date": "2026-11-26",
                "task_status": "Backlog",
                "task_type": "Feature"
              },
              {
                "title": "Forgot Password Feature",
                "description": "Create Forgot Password Page & API Service",
                "priority": "medium",
                "estimated_hours": 4,
                "start_date": "2026-11-28",
                "end_date": "2026-11-28",
                "mom_number": "DR001",
                "mom_date": "2026-11-26",
                "task_status": "Backlog",
                "task_type": "Feature"
              },
              {
                "title": "Reset Password Feature",
                "description": "Create Reset Password Page & API Service",
                "priority": "medium",
                "estimated_hours": 4,
                "start_date": "2026-11-28",
                "end_date": "2026-11-28",
                "mom_number": "DR001",
                "mom_date": "2026-11-26",
                "task_status": "Backlog",
                "task_type": "Feature"
              },
              {
                "title": "User Profile Feature",
                "description": "Create Account Profile Page & API Service",
                "priority": "medium",
                "estimated_hours": 4,
                "start_date": "2026-11-29",
                "end_date": "2026-11-29",
                "mom_number": "DR001",
                "mom_date": "2026-11-26",
                "task_status": "Backlog",
                "task_type": "Feature"
              }
            ]

          }
        ]
      }
    ]
  }
]

export class ExampleSeeder {

  private async makeWorkspace(repo: Repository<Workspace>, payload: Partial<Workspace>) {
    let findWorkspace = await repo.findOne({
      where: {name: payload.name, deleted_at: IsNull()}
    });

    if(!findWorkspace) {
      return await repo.save(repo.create(payload));
    }
    else {
      findWorkspace = {...findWorkspace, ...payload}
      return await repo.save(findWorkspace)
    }
  }


  private async makeProject(repo: Repository<Project>, payload: Partial<Project>, id: string) {
    let find = await repo.findOne({
      where: {name: payload.name, deleted_at: IsNull(), workspace_id: id}
    });

    

    if(!find) {
      return await repo.save(repo.create(payload));
    }
    else {
      find = {...find, ...payload}
      return await repo.save(find)
    }
  }

  private async makeTask(repo: Repository<Task>, payload: Partial<Task>, projectId: string, milestoneId: string) {
    let find = await repo.findOne({
      where: {title: payload.title, deleted_at: IsNull(), project_id: projectId, milestone_id: milestoneId}
    });

    if(!find) {
      return await repo.save(repo.create(payload));
    }
    else {
      find = {...find, ...payload}
      return await repo.save(find)
    }
  }


  private async makeMilestone(repo: Repository<Milestone>, payload: Partial<Milestone>, id: string) {
    let find = await repo.findOne({
      where: {title: payload.title, deleted_at: IsNull(), project_id: id}
    });

    if(!find) {
      return await repo.save(repo.create(payload));
    }
    else {
      find = {...find, ...payload}
      return await repo.save(find)
    }
  }

  public async seed(manager: EntityManager): Promise<void> {
    const repoWorkspace = manager.getRepository(Workspace);

    const findUser = await manager.getRepository(User).findOne({
      where: {email: 'superadmin@system.com', deleted_at: IsNull()}
    });

    if(!findUser) {
      throw new Error('Not found user');
    } 

    for (let i = 0; i < workspaceRecord.length; i++) {
      const elWorkspace = workspaceRecord[i];
      const createAt = new Date()

      const workspace = await this.makeWorkspace(
        repoWorkspace,
        {
          name: elWorkspace.name,
          slug: createSlug(elWorkspace.name),
          created_at: createAt,
          updated_at: createAt,
          created_by: findUser.id,
          updated_by: findUser.id
        }
      )

      if(workspace) {
        await this.executeProject(manager, findUser, workspace.id, elWorkspace.projects, createAt)
      }
    }
  }


  private async  executeProject(manager: EntityManager, user: User, id: string, data: Record<string, any>[], createAt: Date) {
    const repo = manager.getRepository(Project);

    if(data?.length > 0) {

      for (let i = 0; i < data.length; i++) {
        const element = data[i];

        const findType = await manager.getRepository(ProjectType).findOne({
          where: {
            deleted_at: IsNull(),
            name: element['project_type']
          }
        });

        const findStatus = await manager.getRepository(ProjectStatus).findOne({
          where: {
            deleted_at: IsNull(),
            name: element['project_status']
          }
        });

        const result = await this.makeProject(
          repo, 
          {
            name: element['name'],
            key: generateKeyCode(),
            workspace_id: id,
            project_type_id: findType?.id ?? null,
            project_status_id: findStatus?.id ?? null,
            description: element['description'],
            start_date: element['start_date'],
            end_date: element['end_date'],
            created_at: createAt,
            updated_at: createAt,
            created_by: user.id,
            updated_by: user.id
          },
          id
        )

        if(result) {
          await this.executeMilestones(manager, user, result.id, element['milestones'], createAt)
        }
      }

    }
  }


  private async  executeMilestones(manager: EntityManager, user: User, id: string, data: Record<string, any>[], createAt: Date) {
    const repo = manager.getRepository(Milestone);

    if(data?.length > 0) {

      for (let i = 0; i < data.length; i++) {
        const element = data[i];

        const result = await this.makeMilestone(
          repo, 
          {
            title: element['title'],
            description: element['description'],
            status: element['status'],
            project_id: id,
            created_at: createAt,
            updated_at: createAt,
            created_by: user.id,
            updated_by: user.id
          },
          id
        )

        if(result) {
          console.log(`Milestone success make (${result.title} - ${result.id})`)
          await this.executeTask(manager, user, id, result.id, element['tasks'], createAt)
        }
      }

    }
  }


   private async  executeTask(manager: EntityManager, user: User, projectId: string, milestoneId: string, data: Record<string, any>[], createAt: Date){
    const repo = manager.getRepository(Task);

    if(data?.length > 0) {

      for (let i = 0; i < data.length; i++) {
        const element = data[i];

        const taskType = await manager.getRepository(TaskType).findOne({
          where: {
            name: element['task_type'],
            deleted_at: IsNull(),
          }
        });

        const taskStatus = await manager.getRepository(TaskStatus).findOne({
          where: {
            deleted_at: IsNull(),
            name:  element['task_status']
          }
        })

        const result = await this.makeTask(
          repo, 
          {
            project_id: projectId,
            milestone_id: milestoneId,
            task_type_id: taskType?.id,
            task_status_id: taskStatus?.id,
            title: element['title'],
            task_key:  generateKeyCode(),
            description: element['description'],
            priority: element['priority'],
            estimated_hours: element['estimated_hours'],
            start_date: element['start_date'],
            end_date: element['end_date'],
            mom_number: element['mom_number'],
            mom_date: element['mom_date'],
            created_at: createAt,
            updated_at: createAt,
            created_by: user.id,
            updated_by: user.id
          },
          projectId,
          milestoneId
        )

        if(result) {
          console.log(`Make task ${result.title} - [${result.id}]`)
        }
      }

    }
   }

}

export const exampleSeeder = new ExampleSeeder();

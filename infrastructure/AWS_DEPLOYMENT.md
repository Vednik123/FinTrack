# FinTrack AWS deployment

## Region and stack

- Region: `ap-south-1`
- CloudFormation stack: `fintrack-demo`
- Public endpoint: `http://13.201.136.66`
- Backend health: `http://13.201.136.66/q/health`

## Infrastructure

The stack reuses the existing VPC, public/private subnets, route tables,
Internet Gateway, EC2 security group, database security group, and database
subnet group. It adds:

- Private RDS PostgreSQL 16.16, `db.t4g.micro`, Single-AZ
- Public EC2 `t4g.small` running Docker Compose
- Two immutable ECR repositories
- A private encrypted S3 upload bucket
- IAM instance profile for ECR, S3, SSM, CloudWatch, and runtime parameters

RDS is not public. PostgreSQL accepts 5432 only from the EC2 security group.
The EC2 instance uses SSM Session Manager and has no SSH ingress.

## Runtime configuration

Runtime values are stored outside source control:

- `/fintrack/demo/db-password`
- `/fintrack/demo/jwt-public-key`
- `/fintrack/demo/jwt-private-key`

The backend container uses:

- `FINTRACK_STORAGE_PROVIDER=s3`
- `FINTRACK_S3_BUCKET`
- `AWS_REGION=ap-south-1`
- RDS JDBC URL
- Quarkus JWT public/private key locations

## Deployment

Build ARM64 images locally or in an ARM64 build environment:

```powershell
docker buildx build --platform linux/arm64 `
  -t <account>.dkr.ecr.ap-south-1.amazonaws.com/fintrack-backend:<tag> `
  --push backend

docker buildx build --platform linux/arm64 `
  -t <account>.dkr.ecr.ap-south-1.amazonaws.com/fintrack-frontend:<tag> `
  --push frontend
```

Authenticate to ECR before pushing:

```powershell
aws ecr get-login-password --region ap-south-1 |
  docker login --username AWS --password-stdin <account>.dkr.ecr.ap-south-1.amazonaws.com
```

The EC2 deployment Compose file is under `/opt/fintrack` and pulls immutable
ECR tags. Administrative access is through AWS Systems Manager Session Manager.

## Teardown

Before deleting the stack:

1. Back up RDS.
2. Export or migrate objects from the S3 bucket.
3. Confirm the ECR repositories can be retained or emptied.
4. Review CloudFormation deletion policies.

The RDS instance and EC2 resources use delete policies. The ECR repositories
and S3 bucket use retain policies because they may contain application data.

## HTTPS

The current public endpoint uses HTTP because no domain or certificate was
provided. HTTPS requires DNS ownership and a certificate plus an approved
certificate termination mechanism.

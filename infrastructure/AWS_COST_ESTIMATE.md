# FinTrack AWS cost estimate

Approximate on-demand Mumbai-region estimates at the time of deployment:

| Resource | Approximate monthly cost |
|---|---:|
| RDS PostgreSQL `db.t4g.micro`, 20 GiB gp3 | $18 |
| EC2 `t4g.small` | $8 |
| EC2 30 GiB gp3 root volume | $3 |
| Public IPv4 | $3.65 |
| S3/ECR/SSM/CloudWatch | usage-dependent |
| Data transfer | usage-dependent |

Estimated minimum monthly total is approximately $32-35 before credits,
taxes, data transfer, backups beyond the allowance, and usage charges.

The AWS account's current Free Plan eligibility and remaining credits must
be verified in AWS Billing. Credits do not make a resource free after usage
or credit limits are exhausted.

The RDS instance is stopped only by deletion or account-level controls.
To reduce idle cost, stop or delete the EC2 and RDS resources only after
confirming data backup and application availability requirements.

import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Alert, Card, Select, Table, Tag, Typography } from 'antd'
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table'
import React from 'react'
import type {
  User,
  UserAccount,
  UserAddress,
  UserStatus,
  UsersListResponse,
} from '@/types/user'

interface UsersListSearch {
  status?: UserStatus | 'all'
  page?: number
  pageSize?: number
}

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 10
const API_BASE_URL = 'http://localhost:50000'

const statusOptions: Array<{ label: string; value: UserStatus | 'all' }> = [
  { label: 'All statuses', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
  { label: 'Pending', value: 'pending' },
]

const getStatusTagColor = (status: UserStatus): string => {
  switch (status) {
    case 'active':
      return 'green'
    case 'inactive':
      return 'red'
    case 'pending':
      return 'orange'
    default:
      return 'default'
  }
}

const UsersList: React.FunctionComponent = () => {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()

  const currentStatus: UserStatus | 'all' = search.status ?? 'all'
  const currentPage: number = search.page ?? DEFAULT_PAGE
  const currentPageSize: number = search.pageSize ?? DEFAULT_PAGE_SIZE

  const { data, isLoading, isError, error } = useQuery<UsersListResponse, Error>({
    queryKey: ['users', { page: currentPage, pageSize: currentPageSize, status: currentStatus }],
    queryFn: async () => {
      const params = new URLSearchParams()
      params.set('page', String(currentPage))
      params.set('pageSize', String(currentPageSize))
      if (currentStatus && currentStatus !== 'all') {
        params.set('status', currentStatus)
      }

      const response = await fetch(`${API_BASE_URL}/users?${params.toString()}`)
      if (!response.ok) {
        throw new Error('Failed to fetch users')
      }
      const json = (await response.json()) as UsersListResponse
      return json
    },
  })

  const handleStatusChange = (value: UserStatus | 'all') => {
    navigate({
      search: (prev: UsersListSearch): UsersListSearch => ({
        ...prev,
        status: value,
        page: DEFAULT_PAGE,
      }),
    })
  }

  const handleTableChange = (pagination: TablePaginationConfig) => {
    const nextPage = pagination.current ?? DEFAULT_PAGE
    const nextPageSize = pagination.pageSize ?? DEFAULT_PAGE_SIZE

    navigate({
      search: (prev: UsersListSearch): UsersListSearch => ({
        ...prev,
        page: nextPage,
        pageSize: nextPageSize,
      }),
    })
  }

  const columns: ColumnsType<User> = [
    {
      title: 'Full name',
      dataIndex: 'fullName',
      key: 'fullName',
      render: (_, record) => `${record.firstName} ${record.lastName}`,
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: UserStatus) => (
        <Tag color={getStatusTagColor(status)} style={{ textTransform: 'capitalize' }}>
          {status}
        </Tag>
      ),
    },
    {
      title: 'Address',
      dataIndex: 'address',
      key: 'address',
      render: (address: UserAddress) =>
        `${address.street}, ${address.city}, ${address.zip}, ${address.country}`,
    },
    {
      title: 'Account balance',
      dataIndex: 'account',
      key: 'account',
      render: (account: UserAccount) =>
        new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: account.currency,
        }).format(account.balance),
    },
    {
      title: 'Created at',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (value: string) => new Date(value).toLocaleDateString(),
    },
  ]

  return (
    <div className="tw:p-4 tw:space-y-4">
      <div className="tw:flex tw:items-center tw:justify-between">
        <Typography.Title level={2} className="tw:!mb-0">
          Users
        </Typography.Title>
      </div>

      <Card>
        <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-4 tw:mb-4">
          <div className="tw:flex tw:flex-col tw:gap-1">
            <span className="tw:text-sm tw:text-gray-500">Status filter</span>
            <Select
              value={currentStatus}
              onChange={handleStatusChange}
              options={statusOptions}
              style={{ minWidth: 200 }}
            />
          </div>
        </div>

        {isError && (
          <div className="tw:mb-4">
            <Alert
              type="error"
              message="Failed to load users"
              description={error?.message}
              showIcon
            />
          </div>
        )}

        <Table<User>
          rowKey="id"
          loading={isLoading}
          columns={columns}
          dataSource={data?.items ?? []}
          pagination={{
            current: data?.pagination.page ?? currentPage,
            pageSize: data?.pagination.pageSize ?? currentPageSize,
            total: data?.pagination.total ?? 0,
            showSizeChanger: true,
          }}
          onChange={handleTableChange}
        />
      </Card>
    </div>
  )
}

export const Route = createFileRoute('/users/list')({
  component: UsersList,
  validateSearch: (search: Record<string, unknown>): UsersListSearch => {
    const status =
      search.status === 'active' ||
      search.status === 'inactive' ||
      search.status === 'pending' ||
      search.status === 'all'
        ? (search.status as UserStatus | 'all')
        : 'all'

    const pageNumber = Number(search.page) || DEFAULT_PAGE
    const pageSizeNumber = Number(search.pageSize) || DEFAULT_PAGE_SIZE

    return {
      status,
      page: pageNumber,
      pageSize: pageSizeNumber,
    }
  },
})

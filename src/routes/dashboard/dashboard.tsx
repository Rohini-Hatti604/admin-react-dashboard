import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRightOutlined,
  InfoCircleOutlined,
  ThunderboltOutlined,
  PoweroffOutlined,
} from '@ant-design/icons'
import { Alert, Avatar, Breadcrumb, Button, Card, List } from 'antd'
import React from 'react'
import type { User, UsersListResponse } from '@/types/user'

const API_BASE_URL = 'http://localhost:50000'

interface StatsResponse {
  total: number
  active: number
  inactive: number
}

const getInitials = (user: User): string => {
  const first = user.firstName?.[0] ?? ''
  const last = user.lastName?.[0] ?? ''
  return `${first}${last}`.toUpperCase()
}

const fetchUsers = async (params: URLSearchParams): Promise<UsersListResponse> => {
  const response = await fetch(`${API_BASE_URL}/users?${params.toString()}`)
  if (!response.ok) {
    throw new Error('Failed to fetch users')
  }
  const json = (await response.json()) as UsersListResponse
  return json
}

const useUserStats = () => {
  return useQuery<StatsResponse, Error>({
    queryKey: ['users', 'stats'],
    queryFn: async () => {
      const baseParams = new URLSearchParams({
        page: '1',
        pageSize: '1',
      })

      const [all, active, inactive] = await Promise.all([
        fetchUsers(baseParams),
        fetchUsers(new URLSearchParams({ ...Object.fromEntries(baseParams), status: 'active' })),
        fetchUsers(new URLSearchParams({ ...Object.fromEntries(baseParams), status: 'inactive' })),
      ])

      return {
        total: all.pagination.total,
        active: active.pagination.total,
        inactive: inactive.pagination.total,
      }
    },
  })
}

const useLastActiveUsers = () => {
  return useQuery<User[], Error>({
    queryKey: ['users', 'last-active'],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: '1',
        pageSize: '5',
        sortBy: 'createdAt',
        direction: 'DESC',
        status: 'active',
      })

      const data = await fetchUsers(params)
      return data.items
    },
  })
}

const Dashboard: React.FunctionComponent = () => {
  const statsQuery = useUserStats()
  const lastActiveUsersQuery = useLastActiveUsers()

  return (
    <div className="tw:p-6 tw:space-y-10 tw:bg-[#f5f7fb]">
     
      <Card className="tw:rounded-2xl tw:border tw:border-gray-200 tw:shadow-sm tw:mb-4">
        <div className="tw:flex tw:flex-col tw:gap-2">
          <Breadcrumb
            items={[
              { title: 'Home' },
            ]}
          />

          <h1 className="tw:text-2xl tw:font-bold tw:mt-4">Welcome to UserManager</h1>
        </div>
      </Card>

      
      <div className="tw:mt-6">
        <div>
          {statsQuery.isError && (
            <Alert
              type="error"
              message="Failed to load user statistics"
              description={statsQuery.error?.message}
              showIcon
              className="tw:mb-2"
            />
          )}

          <div className="tw:grid tw:grid-cols-1 tw:md:grid-cols-3 tw:gap-6">
            <div className="tw:flex tw:flex-col tw:gap-2 tw:rounded-2xl tw:bg-white tw:px-6 tw:py-4 tw:shadow-sm">
              <div className="tw:flex tw:items-center tw:justify-between tw:pb-2 tw:mb-2 tw:border-b tw:border-gray-200">
                <span className="tw:text-xs tw:font-medium tw:text-gray-600">Total users</span>
                <InfoCircleOutlined className="tw:text-gray-400" />
              </div>
              <div className="tw:text-2xl tw:font-semibold">
                {statsQuery.data?.total ?? 0}
              </div>
              <span className="tw:text-xs tw:text-gray-500">Total registered accounts</span>
            </div>
            <div className="tw:flex tw:flex-col tw:gap-2 tw:rounded-2xl tw:bg-white tw:px-6 tw:py-4 tw:shadow-sm">
              <div className="tw:flex tw:items-center tw:justify-between tw:pb-2 tw:mb-2 tw:border-b tw:border-gray-200">
                <span className="tw:text-xs tw:font-medium tw:text-gray-600">Active users</span>
                <ThunderboltOutlined className="tw:text-gray-400" />
              </div>
              <div className="tw:text-2xl tw:font-semibold tw:text-emerald-700">
                {statsQuery.data?.active ?? 0}
              </div>
              <span className="tw:text-xs tw:text-gray-500">Total active account</span>
            </div>
            <div className="tw:flex tw:flex-col tw:gap-2 tw:rounded-2xl tw:bg-white tw:px-6 tw:py-4 tw:shadow-sm">
              <div className="tw:flex tw:items-center tw:justify-between tw:pb-2 tw:mb-2 tw:border-b tw:border-gray-200">
                <span className="tw:text-xs tw:font-medium tw:text-gray-600">Inactive users</span>
                <PoweroffOutlined className="tw:text-gray-400" />
              </div>
              <div className="tw:text-2xl tw:font-semibold tw:text-red-700">
                {statsQuery.data?.inactive ?? 0}
              </div>
              <span className="tw:text-xs tw:text-gray-500">Total inactive account</span>
            </div>
          </div>
        </div>
      </div>

      {/* Last active users card */}
      <Card
        className="tw:rounded-2xl tw:border tw:border-gray-200 tw:shadow-sm"
        title="Last active users"
        extra={
          <Button type="link" icon={<ArrowRightOutlined />}>
            <Link to="/users/list">All users</Link>
          </Button>
        }
      >
        {lastActiveUsersQuery.isError && (
          <Alert
            type="error"
            message="Failed to load last active users"
            description={lastActiveUsersQuery.error?.message}
            showIcon
            className="tw:mb-4"
          />
        )}

        <List
          loading={lastActiveUsersQuery.isLoading}
          dataSource={lastActiveUsersQuery.data ?? []}
          renderItem={(user) => (
            <List.Item>
              <div className="tw:flex tw:items-center tw:gap-3 tw:flex-1">
                <Avatar
                  style={{ backgroundColor: '#ff9f43', color: '#ffffff' }}
                >
                  {getInitials(user)}
                </Avatar>
                <div className="tw:flex tw:flex-col tw:gap-1">
                  <span className="tw:font-medium">{`${user.firstName} ${user.lastName}`}</span>
                  <span className="tw:text-sm tw:text-gray-500">{user.email}</span>
                </div>
              </div>
              <div className="tw:text-xs tw:text-gray-500">
                {new Date(user.createdAt).toLocaleDateString('de-DE')}
              </div>
            </List.Item>
          )}
        />
      </Card>
    </div>
  )
}

export const Route = createFileRoute('/')({
  component: Dashboard,
})

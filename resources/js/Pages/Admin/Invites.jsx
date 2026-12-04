import React, { useState, useEffect, useMemo } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import { route } from 'ziggy-js';
import debounce from 'lodash/debounce';
import AppLayout from '@/Layouts/AppLayout';
import InputError from '@/Components/Modals/InputError';
import TextInput from '@/Components/Fields/TextInput';
import { ExclamationCircleIcon } from '@heroicons/react/16/solid';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { fetchAllInstitutions } from '@/utils/institutions';

export default function Invites({ invites, filters = {} }) {
  const {
    data,
    setData,
    post,
    delete: destroy,
    processing,
    errors,
    reset,
  } = useForm({
    email: '',
    role: 'MODEL_OWNER',
    institution_id: '',
    expires_in_days: 30,
  });

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [institutions, setInstitutions] = useState([]);
  const [loadingInstitutions, setLoadingInstitutions] = useState(true);
  const [perPage, setPerPage] = useState(
    filters.per_page ? String(filters.per_page) : '20',
  );

  useEffect(() => {
    fetchAllInstitutions()
      .then(list => {
        setInstitutions(list);
        setLoadingInstitutions(false);
      })
      .catch(err => {
        console.error('Error fetching institutions:', err);
        setLoadingInstitutions(false);
      });
  }, []);

  useEffect(() => {
    if (filters && filters.per_page) {
      setPerPage(String(filters.per_page));
    } else {
      setPerPage('20');
    }
  }, [filters?.per_page]);

  const [search, setSearch] = useState(filters.search ?? '');

  // Filter as the user types; a new search starts back on page 1.
  const debouncedSearch = useMemo(
    () =>
      debounce((value, rowsPerPage) => {
        router.get(
          route('admin.invites'),
          { search: value.trim() || undefined, per_page: rowsPerPage },
          {
            only: ['invites', 'filters'],
            preserveScroll: true,
            preserveState: true,
            replace: true,
          },
        );
      }, 300),
    [],
  );

  useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

  const handleSearchChange = event => {
    setSearch(event.target.value);
    debouncedSearch(event.target.value, perPage);
  };

  const handlePerPageChange = event => {
    const value = event.target.value;
    setPerPage(value);
    router.get(
      route('admin.invites'),
      { per_page: value, search: filters.search || undefined },
      { preserveScroll: true, preserveState: true },
    );
  };

  const handlePageChange = page => {
    if (!page || page === invites.current_page) {
      return;
    }
    const targetPage = Math.max(1, Math.min(page, invites.last_page ?? 1));
    router.get(
      route('admin.invites'),
      {
        page: targetPage,
        per_page: perPage,
        search: filters.search || undefined,
      },
      { preserveScroll: true, preserveState: true },
    );
  };

  const paginationPages = useMemo(() => {
    const currentPage = invites.current_page ?? 1;
    const lastPage = invites.last_page ?? 1;

    if (lastPage <= 7) {
      return Array.from({ length: lastPage }, (_, idx) => idx + 1);
    }

    const pages = [];
    const delta = 1;
    let start = Math.max(2, currentPage - delta);
    let end = Math.min(lastPage - 1, currentPage + delta);

    if (currentPage - delta <= 2) {
      end = Math.min(lastPage - 1, end + (delta - (currentPage - 2)));
    }
    if (currentPage + delta >= lastPage - 1) {
      start = Math.max(2, start - (delta - (lastPage - 1 - currentPage)));
    }

    pages.push(1);
    if (start > 2) {
      pages.push('ellipsis-start');
    }
    for (let page = start; page <= end; page += 1) {
      pages.push(page);
    }
    if (end < lastPage - 1) {
      pages.push('ellipsis-end');
    }
    if (lastPage > 1) {
      pages.push(lastPage);
    }

    return pages;
  }, [invites.current_page, invites.last_page]);

  const submit = e => {
    e.preventDefault();
    e.target.classList.add('was-validated');
    if (!e.target.checkValidity()) {
      e.target.querySelector(':invalid')?.focus();
      return;
    }
    post(route('admin.invites.create'), {
      onSuccess: () => {
        e.target.classList.remove('was-validated');
        reset();
        setShowCreateForm(false);
      },
    });
  };

  // Hidden until email functionality is implemented
  // const resendInvite = inviteId => {
  //   post(route('admin.invites.resend', inviteId));
  // };

  const deleteInvite = inviteId => {
    if (confirm('Are you sure you want to delete this invite?')) {
      destroy(route('admin.invites.delete', inviteId));
    }
  };

  const formatDate = dateString => {
    return new Date(dateString).toLocaleDateString();
  };

  const copyInviteCode = (inviteId, inviteCode) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(inviteCode)
        .then(() => {
          setCopiedId(inviteId);
          setTimeout(() => setCopiedId(null), 2000);
        })
        .catch(err => {
          console.error('Failed to copy:', err);
          alert('Failed to copy to clipboard');
        });
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = inviteCode;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        setCopiedId(inviteId);
        setTimeout(() => setCopiedId(null), 2000);
      } catch (err) {
        console.error('Failed to copy:', err);
        alert('Failed to copy to clipboard');
      }
      document.body.removeChild(textArea);
    }
  };

  const getStatusBadge = invite => {
    if (invite.is_used) {
      return (
        <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-800">
          Used
        </span>
      );
    }
    if (new Date(invite.expires_at) < new Date()) {
      return (
        <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-800">
          Expired
        </span>
      );
    }
    return (
      <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800">
        Active
      </span>
    );
  };

  return (
    <>
      <Head title="Manage Invites" />
      <AppLayout>
        <div className="py-12">
          <div className="mx-auto max-w-7xl sm:px-6 lg:px-8">
            <div className="overflow-hidden bg-white p-6 shadow-xl sm:rounded-lg">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-semibold text-gray-900">
                  Manage Invites
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(!showCreateForm)}
                  className="btn btn-primary"
                >
                  {showCreateForm ? 'Cancel' : 'Create New Invite'}
                </button>
              </div>

              {showCreateForm && (
                <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <h3 className="mb-4 text-lg font-medium text-gray-900">
                    Create New Invite
                  </h3>
                  <form noValidate onSubmit={submit}>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="form-field flex flex-col">
                        <label className="form-label" htmlFor="email">
                          Email
                        </label>
                        <TextInput
                          id="email"
                          type="email"
                          className="mt-1 block w-full"
                          value={data.email}
                          onChange={e => setData('email', e.target.value)}
                          required
                          aria-describedby="email_error"
                        />
                        <p id="email_error" className="form-field-error">
                          <ExclamationCircleIcon
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                          Please enter a valid email.
                        </p>
                        <InputError message={errors.email} className="mt-2" />
                      </div>

                      <div className="form-field flex flex-col">
                        <label className="form-label" htmlFor="role">
                          Role
                        </label>
                        <select
                          id="role"
                          className="mt-1 block w-full"
                          value={data.role}
                          onChange={e => {
                            const role = e.target.value;
                            setData(data => ({
                              ...data,
                              role,
                              institution_id:
                                role === 'DATAKINDER'
                                  ? ''
                                  : data.institution_id,
                            }));
                          }}
                        >
                          <option value="MODEL_OWNER">Model Owner</option>
                          <option value="DATAKINDER">Datakinder</option>
                        </select>
                        <InputError message={errors.role} className="mt-2" />
                      </div>

                      <div className="form-field flex flex-col">
                        <label className="form-label" htmlFor="institution_id">
                          {data.role === 'MODEL_OWNER'
                            ? 'Institution'
                            : 'Institution (Optional)'}
                        </label>
                        <select
                          id="institution_id"
                          className="mt-1 block w-full"
                          value={data.institution_id}
                          onChange={e =>
                            setData('institution_id', e.target.value)
                          }
                          disabled={loadingInstitutions}
                          required={data.role === 'MODEL_OWNER'}
                          aria-describedby="institution_id_error"
                        >
                          <option value="">
                            {loadingInstitutions
                              ? 'Loading institutions...'
                              : data.role === 'MODEL_OWNER'
                                ? 'Select an institution'
                                : 'Select an institution (optional)'}
                          </option>
                          {institutions.map(inst => (
                            <option key={inst.inst_id} value={inst.inst_id}>
                              {inst.name}
                            </option>
                          ))}
                        </select>
                        <p
                          id="institution_id_error"
                          className="form-field-error"
                        >
                          <ExclamationCircleIcon
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                          Please select an institution.
                        </p>
                        <InputError
                          message={errors.institution_id}
                          className="mt-2"
                        />
                      </div>

                      <div className="form-field flex flex-col">
                        <label className="form-label" htmlFor="expires_in_days">
                          Expires In (Days)
                        </label>
                        <TextInput
                          id="expires_in_days"
                          type="number"
                          min="1"
                          max="30"
                          className="mt-1 block w-full"
                          value={data.expires_in_days}
                          onChange={e =>
                            setData('expires_in_days', e.target.value)
                          }
                        />
                        <InputError
                          message={errors.expires_in_days}
                          className="mt-2"
                        />
                      </div>
                    </div>

                    <div className="mt-4">
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={processing}
                      >
                        Create Invite
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="overflow-x-auto">
                <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-lg font-semibold text-gray-700">
                    Invites
                  </h2>
                  <div className="flex flex-col gap-2 text-sm text-gray-600 sm:flex-row sm:items-center sm:gap-4">
                    <div className="relative sm:w-80 sm:shrink-0">
                      <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-gray-500" />
                      <input
                        type="search"
                        value={search}
                        onChange={handleSearchChange}
                        placeholder="Search Users"
                        aria-label="Search invites by email"
                        className="pl-11!"
                      />
                    </div>
                    <span>Rows per page:</span>
                    <select
                      value={perPage}
                      onChange={handlePerPageChange}
                      className="rounded-md border border-gray-300 bg-white py-1 pr-8 pl-2 text-sm leading-normal focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    >
                      <option value="20">20</option>
                      <option value="50">50</option>
                      <option value="100">100</option>
                      <option value="200">200</option>
                      <option value="all">All</option>
                    </select>
                  </div>
                </div>
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">
                        Email
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">
                        Invite Code
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">
                        Role
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">
                        Expires
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">
                        Created
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium tracking-wider text-gray-500 uppercase">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {invites.data.map(invite => (
                      <tr key={invite.id}>
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">
                          <div className="flex flex-col gap-1">
                            <div>{invite.email}</div>
                            {invite.institution_id && (
                              <div className="text-xs font-normal text-gray-400">
                                {institutions.find(
                                  inst =>
                                    inst.inst_id === invite.institution_id,
                                )?.name || invite.institution_id}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm whitespace-nowrap text-gray-500">
                          <div className="relative inline-block">
                            <button
                              onClick={() =>
                                copyInviteCode(invite.id, invite.invite_code)
                              }
                              className={`group flex items-center gap-2 rounded px-2 py-1 transition-colors ${
                                copiedId === invite.id
                                  ? 'bg-green-100'
                                  : 'bg-gray-100 hover:bg-gray-200'
                              }`}
                              title={
                                copiedId === invite.id
                                  ? 'Copied!'
                                  : 'Click to copy'
                              }
                            >
                              <code className="text-xs">
                                {invite.invite_code}
                              </code>
                              {copiedId === invite.id ? (
                                <svg
                                  className="h-4 w-4 text-green-600"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                              ) : (
                                <svg
                                  className="h-4 w-4 text-gray-400 group-hover:text-gray-600"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                  />
                                </svg>
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm whitespace-nowrap text-gray-500">
                          <span className="capitalize">{invite.role}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(invite)}
                        </td>
                        <td className="px-6 py-4 text-sm whitespace-nowrap text-gray-500">
                          {formatDate(invite.expires_at)}
                        </td>
                        <td className="px-6 py-4 text-sm whitespace-nowrap text-gray-500">
                          {formatDate(invite.created_at)}
                        </td>
                        <td className="px-6 py-4 text-sm font-medium whitespace-nowrap">
                          <div className="flex space-x-2">
                            {/* Hidden until email functionality is implemented */}
                            {/* {!invite.is_used &&
                              new Date(invite.expires_at) > new Date() && (
                                <button
                                  onClick={() => resendInvite(invite.id)}
                                  className="text-indigo-600 hover:text-indigo-900"
                                >
                                  Resend
                                </button>
                              )} */}
                            {!invite.is_used && (
                              <button
                                onClick={() => deleteInvite(invite.id)}
                                className="text-red-600 hover:text-red-900"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {invites.total > 0 && invites.last_page > 1 && (
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-sm text-gray-600">
                    Showing {invites.from} to {invites.to} of {invites.total}{' '}
                    invites
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handlePageChange((invites.current_page ?? 1) - 1)
                      }
                      disabled={!invites.prev_page_url}
                      className={`rounded px-3 py-1 text-sm ${
                        invites.prev_page_url
                          ? 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                          : 'cursor-not-allowed border border-transparent bg-gray-100 text-gray-400'
                      }`}
                    >
                      Previous
                    </button>
                    {paginationPages.map((page, index) => {
                      if (
                        page === 'ellipsis-start' ||
                        page === 'ellipsis-end'
                      ) {
                        return (
                          <span
                            key={`${page}-${index}`}
                            className="px-2 text-sm text-gray-400"
                          >
                            ...
                          </span>
                        );
                      }

                      const pageNumber = Number(page);
                      const isActive =
                        pageNumber === (invites.current_page ?? 1);

                      return (
                        <button
                          type="button"
                          key={`page-${pageNumber}`}
                          onClick={() => handlePageChange(pageNumber)}
                          disabled={isActive}
                          className={`rounded px-3 py-1 text-sm ${
                            isActive
                              ? 'bg-indigo-600 text-white'
                              : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                          } ${isActive ? 'cursor-default' : ''}`}
                        >
                          {pageNumber}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() =>
                        handlePageChange((invites.current_page ?? 1) + 1)
                      }
                      disabled={!invites.next_page_url}
                      className={`rounded px-3 py-1 text-sm ${
                        invites.next_page_url
                          ? 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                          : 'cursor-not-allowed border border-transparent bg-gray-100 text-gray-400'
                      }`}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}

              {invites.data.length === 0 && (
                <div className="py-8 text-center text-gray-500">
                  {filters.search
                    ? `No invites match "${filters.search}".`
                    : 'No invites found.'}
                </div>
              )}
            </div>
          </div>
        </div>
      </AppLayout>
    </>
  );
}
